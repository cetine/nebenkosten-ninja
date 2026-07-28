import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  clientIp, enforceRateLimit, isRateLimitConfigured, RATE_LIMITS, GLOBAL_RATE_LIMIT_IDENTIFIER, firstInWindow,
  hashClientIp,
} from '../rateLimit.js';

const req = (headers: Record<string, string>) => ({ headers, method: 'POST' }) as never;

// A default salt for every test in this file — enforceRateLimit's default identifier resolution
// now hashes clientIp(req) via RATE_LIMIT_IP_SALT (Befund C2), so tests exercising the real
// per-IP path need it set to reach `bump` at all. Tests specifically about the MISSING-salt
// behavior delete it locally in their own beforeEach (which runs after this one).
beforeEach(() => {
  process.env.RATE_LIMIT_IP_SALT = 'test-ip-salt';
});
afterEach(() => {
  delete process.env.RATE_LIMIT_IP_SALT;
});

function fakeRes() {
  const sent: { status?: number; body?: unknown; headers: Record<string, string> } = { headers: {} };
  const res = {
    status(code: number) { sent.status = code; return res; },
    json(body: unknown) { sent.body = body; return res; },
    setHeader(name: string, value: string) { sent.headers[name] = String(value); },
  };
  return { res: res as never, sent };
}

describe('clientIp', () => {
  it('bevorzugt den von Vercel gesetzten Header', () => {
    expect(clientIp(req({ 'x-vercel-forwarded-for': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' }))).toBe('9.9.9.9');
  });

  it('nimmt sonst den ersten Eintrag aus x-forwarded-for', () => {
    expect(clientIp(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }))).toBe('1.1.1.1');
  });

  it('liefert einen stabilen Ersatzwert, wenn nichts da ist', () => {
    expect(clientIp(req({}))).toBe('unknown');
  });

  it('kürzt überlange Werte', () => {
    expect(clientIp(req({ 'x-forwarded-for': 'a'.repeat(500) })).length).toBeLessThanOrEqual(64);
  });
});

describe('RATE_LIMITS', () => {
  it('deckt alle kostenrelevanten Endpunkte ab', () => {
    expect(Object.keys(RATE_LIMITS).sort()).toEqual(['checkout', 'ocr', 'track', 'verify', 'vision', 'visionGlobal']);
  });

  it('hält den Bildpfad am kürzesten Zügel', () => {
    expect(RATE_LIMITS.vision.limit).toBeLessThanOrEqual(RATE_LIMITS.ocr.limit);
  });

  it('visionGlobal hat einen eigenen Bucket, getrennt von der Pro-IP-Regel', () => {
    expect(RATE_LIMITS.visionGlobal.bucket).not.toBe(RATE_LIMITS.vision.bucket);
  });
});

describe('enforceRateLimit', () => {
  const request = req({ 'x-forwarded-for': '5.5.5.5' });

  it('lässt unterhalb des Limits durch und antwortet nicht', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockResolvedValue(1);
    await expect(enforceRateLimit(request, res, RATE_LIMITS.vision, 'deny', bump)).resolves.toBe(true);
    expect(sent.status).toBeUndefined();
    // Befund C2: the identifier handed to `bump` is the SALTED HASH of the IP, never the IP
    // itself — hashClientIp is the same function enforceRateLimit uses internally, so this stays
    // in sync automatically if the hashing scheme ever changes.
    expect(bump).toHaveBeenCalledWith(RATE_LIMITS.vision, hashClientIp('5.5.5.5'));
  });

  it('lässt den letzten erlaubten Aufruf durch', async () => {
    const { res } = fakeRes();
    const bump = vi.fn().mockResolvedValue(RATE_LIMITS.vision.limit);
    await expect(enforceRateLimit(request, res, RATE_LIMITS.vision, 'deny', bump)).resolves.toBe(true);
  });

  it('antwortet oberhalb des Limits mit 429 und Retry-After', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockResolvedValue(RATE_LIMITS.vision.limit + 1);
    await expect(enforceRateLimit(request, res, RATE_LIMITS.vision, 'deny', bump)).resolves.toBe(false);
    expect(sent.status).toBe(429);
    expect(sent.body).toEqual({ error: 'rate_limited' });
    expect(Number(sent.headers['Retry-After'])).toBeGreaterThan(0);
  });

  it('antwortet 503, wenn der Zähler ausfällt und deny gewählt ist', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockRejectedValue(new Error('supabase down'));
    await expect(enforceRateLimit(request, res, RATE_LIMITS.vision, 'deny', bump)).resolves.toBe(false);
    expect(sent.status).toBe(503);
  });

  it('lässt durch, wenn der Zähler ausfällt und allow gewählt ist', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockRejectedValue(new Error('supabase down'));
    await expect(enforceRateLimit(request, res, RATE_LIMITS.track, 'allow', bump)).resolves.toBe(true);
    expect(sent.status).toBeUndefined();
  });
});

/** Für RATE_LIMITS.visionGlobal: ein Bucket, den ALLE Aufrufer teilen, unabhängig von ihrer IP. */
describe('enforceRateLimit mit options.identifier (globale Notbremse, z. B. RATE_LIMITS.visionGlobal)', () => {
  const request = req({ 'x-forwarded-for': '5.5.5.5' });

  it('bumpt mit dem festen Bezeichner statt clientIp(req)', async () => {
    const { res } = fakeRes();
    const bump = vi.fn().mockResolvedValue(1);
    await enforceRateLimit(request, res, RATE_LIMITS.visionGlobal, 'deny', bump, { identifier: GLOBAL_RATE_LIMIT_IDENTIFIER });
    expect(bump).toHaveBeenCalledWith(RATE_LIMITS.visionGlobal, GLOBAL_RATE_LIMIT_IDENTIFIER);
  });

  it('zwei Aufrufe von unterschiedlichen IPs landen im selben Zähler', async () => {
    const bump = vi.fn().mockResolvedValue(1);
    const requestA = req({ 'x-forwarded-for': '1.1.1.1' });
    const requestB = req({ 'x-forwarded-for': '2.2.2.2' });
    await enforceRateLimit(requestA, fakeRes().res, RATE_LIMITS.visionGlobal, 'deny', bump, { identifier: GLOBAL_RATE_LIMIT_IDENTIFIER });
    await enforceRateLimit(requestB, fakeRes().res, RATE_LIMITS.visionGlobal, 'deny', bump, { identifier: GLOBAL_RATE_LIMIT_IDENTIFIER });
    expect(bump.mock.calls[0][1]).toBe(bump.mock.calls[1][1]);
  });

  it('options.onCount meldet den frischen Zählerstand bei Erfolg', async () => {
    const { res } = fakeRes();
    const bump = vi.fn().mockResolvedValue(42);
    const onCount = vi.fn();
    await enforceRateLimit(request, res, RATE_LIMITS.visionGlobal, 'deny', bump, { onCount });
    expect(onCount).toHaveBeenCalledWith(42);
  });

  it('options.onCount feuert NICHT, wenn der Zähler ausfällt', async () => {
    const { res } = fakeRes();
    const bump = vi.fn().mockRejectedValue(new Error('down'));
    const onCount = vi.fn();
    await enforceRateLimit(request, res, RATE_LIMITS.visionGlobal, 'allow', bump, { onCount });
    expect(onCount).not.toHaveBeenCalled();
  });

  it('options.errorCode ersetzt den error-Code im 429-Body', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockResolvedValue(RATE_LIMITS.visionGlobal.limit + 1);
    await expect(
      enforceRateLimit(request, res, RATE_LIMITS.visionGlobal, 'deny', bump, { errorCode: 'capacity_exhausted' }),
    ).resolves.toBe(false);
    expect(sent.status).toBe(429);
    expect(sent.body).toEqual({ error: 'capacity_exhausted' });
  });

  it('ohne errorCode bleibt der bisherige Vertrag (rate_limited) unverändert', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockResolvedValue(RATE_LIMITS.visionGlobal.limit + 1);
    await enforceRateLimit(request, res, RATE_LIMITS.visionGlobal, 'deny', bump);
    expect(sent.body).toEqual({ error: 'rate_limited' });
  });
});

/** Review Runde 2, Befund 2: the one-shot "already warned this window" gate used by
 *  api/vision-extract.ts to fire its quota warning exactly once, built on the same atomic
 *  counter store as enforceRateLimit rather than an in-process flag (which would fire once per
 *  Vercel instance, not once per window). */
describe('firstInWindow', () => {
  const rule = { bucket: 'test_warned', limit: 1, windowSeconds: 86_400 };

  it('is true on the first bump for a (rule, identifier) pair', async () => {
    const bump = vi.fn().mockResolvedValue(1);
    await expect(firstInWindow(rule, 'global', bump)).resolves.toBe(true);
    expect(bump).toHaveBeenCalledWith(rule, 'global');
  });

  it('is false on every later bump in the same window', async () => {
    const bump = vi.fn().mockResolvedValue(2);
    await expect(firstInWindow(rule, 'global', bump)).resolves.toBe(false);
  });

  it('is false — not throwing — when the underlying counter fails (stay silent rather than risk spamming)', async () => {
    const bump = vi.fn().mockRejectedValue(new Error('supabase down'));
    await expect(firstInWindow(rule, 'global', bump)).resolves.toBe(false);
  });

  it('a sequence of bumps: only the very first call in the window sees true', async () => {
    let count = 0;
    const bump = vi.fn().mockImplementation(async () => { count += 1; return count; });
    const results: boolean[] = [];
    for (let i = 0; i < 5; i++) {
      results.push(await firstInWindow(rule, 'global', bump));
    }
    expect(results).toEqual([true, false, false, false, false]);
  });
});

/**
 * "Nicht konfiguriert" (lokale Entwicklung ohne Supabase-Env) ist bewusst KEIN
 * Ausfall: Der Default-Zähler (kein `bump` übergeben) greift nur auf Supabase
 * zu, wenn SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY gesetzt sind. Ohne die
 * beiden würde ein 'deny'-Regelwerk (die KI-Pfade) sonst jeden lokalen
 * Aufruf mit 503 blockieren — das wäre für die tägliche Entwicklung unbrauchbar.
 * Siehe Kopfkommentar in rateLimit.ts.
 */
describe('enforceRateLimit ohne konfiguriertes Supabase (Default-Zähler, kein bump übergeben)', () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
  });

  it('isRateLimitConfigured ist false, solange SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY oder RATE_LIMIT_IP_SALT fehlt (Befund C2: jetzt drei statt zwei Variablen)', () => {
    expect(isRateLimitConfigured()).toBe(false);
    process.env.SUPABASE_URL = 'https://proj.supabase.co';
    expect(isRateLimitConfigured()).toBe(false);
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    // RATE_LIMIT_IP_SALT ist über das globale beforeEach dieser Datei bereits gesetzt.
    expect(isRateLimitConfigured()).toBe(true);
  });

  it("lässt eine 'deny'-Regel (KI-Pfad) durch, ohne Supabase anzufragen", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { res, sent } = fakeRes();
    await expect(enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res, RATE_LIMITS.ocr, 'deny')).resolves.toBe(true);
    expect(sent.status).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lässt eine 'allow'-Regel (Telemetrie) ebenfalls durch, ohne Supabase anzufragen", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const { res, sent } = fakeRes();
    await expect(enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res, RATE_LIMITS.track, 'allow')).resolves.toBe(true);
    expect(sent.status).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

/**
 * Abschluss-Review, Befund C2: fehlt RATE_LIMIT_IP_SALT, darf `enforceRateLimit` NIEMALS auf die
 * rohe IP zurückfallen — genau das wäre der Fehler, den dieser Fix behebt. Die betroffene Regel
 * muss stattdessen genauso durchlassen wie eine "nicht konfigurierte" Regel, OHNE `bump` je
 * aufzurufen (siehe Kopfkommentar in rateLimit.ts, Abschnitt "Missing RATE_LIMIT_IP_SALT").
 */
describe('enforceRateLimit ohne RATE_LIMIT_IP_SALT (Default-Identifier)', () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    delete process.env.RATE_LIMIT_IP_SALT;
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
  });

  it('lässt durch, OHNE bump aufzurufen, wenn kein Salt gesetzt ist', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn();
    await expect(
      enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res, RATE_LIMITS.vision, 'deny', bump),
    ).resolves.toBe(true);
    expect(sent.status).toBeUndefined();
    expect(bump).not.toHaveBeenCalled();
  });

  it('betrifft NICHT Regeln mit festem options.identifier (z. B. RATE_LIMITS.visionGlobal — nie IP-abgeleitet)', async () => {
    const { res } = fakeRes();
    const bump = vi.fn().mockResolvedValue(1);
    await expect(
      enforceRateLimit(req({}), res, RATE_LIMITS.visionGlobal, 'deny', bump, { identifier: GLOBAL_RATE_LIMIT_IDENTIFIER }),
    ).resolves.toBe(true);
    expect(bump).toHaveBeenCalledWith(RATE_LIMITS.visionGlobal, GLOBAL_RATE_LIMIT_IDENTIFIER);
  });

  it('isRateLimitConfigured ist false, selbst wenn Supabase vollständig konfiguriert ist', () => {
    process.env.SUPABASE_URL = 'https://proj.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    expect(isRateLimitConfigured()).toBe(false);
  });
});

/**
 * Wie "Befund 1" unten, nur für das zweite, unabhängige Warn-Flag (fehlendes Salt statt
 * fehlendem Supabase). Eigenes frisches Modul aus demselben Grund: das Einmal-pro-Prozess-Flag
 * darf nicht schon durch einen früheren Test in dieser Datei verbraucht sein.
 */
describe('rateLimit: einmalige Warnung bei fehlendem RATE_LIMIT_IP_SALT', () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    delete process.env.RATE_LIMIT_IP_SALT;
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('warnt genau einmal pro Prozess, auch über mehrere Aufrufe hinweg', async () => {
    vi.resetModules();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fresh = await import('../rateLimit.js');

    const { res: res1 } = fakeRes();
    const { res: res2 } = fakeRes();
    await fresh.enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res1, fresh.RATE_LIMITS.ocr, 'deny');
    await fresh.enforceRateLimit(req({ 'x-forwarded-for': '6.6.6.6' }), res2, fresh.RATE_LIMITS.ocr, 'deny');

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0][0])).toContain('RATE_LIMIT_IP_SALT');
    warnSpy.mockRestore();
  });
});

/**
 * Befund 1 (Fix-Review): "nicht konfiguriert" darf nicht lautlos sein. Nutzt
 * ein frisches Modul (vi.resetModules() + dynamischer Import), damit das
 * Einmal-pro-Prozess-Flag unabhängig vom Test-Ausführungsverlauf sonst im
 * Fail ist — sonst hätten die Tests in der vorigen describe() den Warnhinweis
 * bereits ausgelöst.
 */
describe('rateLimit: einmalige Warnung bei fehlender Konfiguration (Befund 1)', () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it('warnt genau einmal pro Prozess, auch über mehrere Aufrufe hinweg', async () => {
    vi.resetModules();
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const fresh = await import('../rateLimit.js');

    const { res: res1 } = fakeRes();
    const { res: res2 } = fakeRes();
    await fresh.enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res1, fresh.RATE_LIMITS.ocr, 'deny');
    await fresh.enforceRateLimit(req({ 'x-forwarded-for': '6.6.6.6' }), res2, fresh.RATE_LIMITS.ocr, 'deny');

    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0][0])).toContain('rateLimitConfigured');
    warnSpy.mockRestore();
  });
});

/** Der echte Default-Zähler, sobald Supabase konfiguriert ist: REST-Aufruf der
 *  Postgres-Funktion aus supabase/migrations/0002_rate_limits.sql. */
describe('enforceRateLimit mit konfiguriertem Supabase (Default-Zähler)', () => {
  const ORIGINAL_ENV = { ...process.env };

  beforeEach(() => {
    process.env.SUPABASE_URL = 'https://proj.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-secret';
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
  });

  it('ruft die RPC-Funktion mit Service-Key-Headern und den richtigen Parametern auf', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(1) });
    vi.stubGlobal('fetch', fetchMock);
    const { res, sent } = fakeRes();
    await expect(
      enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res, RATE_LIMITS.ocr),
    ).resolves.toBe(true);
    expect(sent.status).toBeUndefined();

    const [url, init] = fetchMock.mock.calls[0] as [string, { headers: Record<string, string>; body: string }];
    expect(url).toBe('https://proj.supabase.co/rest/v1/rpc/bump_rate_limit');
    expect(init.headers.apikey).toBe('service-secret');
    expect(init.headers.authorization).toBe('Bearer service-secret');
    expect(JSON.parse(init.body)).toEqual({
      p_bucket: 'ocr', p_identifier: hashClientIp('5.5.5.5'), p_window_seconds: RATE_LIMITS.ocr.windowSeconds,
    });
  });

  it('antwortet 429, wenn die RPC-Funktion ein Zählerstand über dem Limit meldet', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve(RATE_LIMITS.ocr.limit + 1) }));
    const { res, sent } = fakeRes();
    await expect(enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res, RATE_LIMITS.ocr)).resolves.toBe(false);
    expect(sent.status).toBe(429);
  });

  it('antwortet 503, wenn die RPC-Funktion einen Fehlerstatus liefert', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, text: () => Promise.resolve('boom') }));
    const { res, sent } = fakeRes();
    await expect(enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res, RATE_LIMITS.ocr, 'deny')).resolves.toBe(false);
    expect(sent.status).toBe(503);
  });

  it('antwortet 503 bei einer nicht-numerischen Antwort (defensiv gegen kaputte RPC-Antworten)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve('not-a-number') }));
    const { res, sent } = fakeRes();
    await expect(enforceRateLimit(req({ 'x-forwarded-for': '5.5.5.5' }), res, RATE_LIMITS.ocr, 'deny')).resolves.toBe(false);
    expect(sent.status).toBe(503);
  });
});
