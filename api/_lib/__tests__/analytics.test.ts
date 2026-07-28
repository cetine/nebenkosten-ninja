import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { insertEvent, insertError, isAnalyticsConfigured, ALLOWED_EVENTS } from '../analytics';
import trackHandler from '../../track';
import type { ApiRequest, ApiResponse } from '../http';

const ORIGINAL_ENV = { ...process.env };

function mockRes() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    headers: {} as Record<string, string>,
    status(code: number) { this.statusCode = code; return this; },
    json(payload: unknown) { this.body = payload; },
    setHeader(name: string, value: string) { this.headers[name] = value; },
  };
  return res as unknown as ApiResponse & { statusCode: number; body: unknown; headers: Record<string, string> };
}

/** PostgREST returns 201 + empty body when Prefer: return=minimal is set (events/
 *  errors inserts); the rate-limit RPC returns the new count as a bare JSON
 *  number instead, so this also doubles as its "well under the limit" stub. */
function okResponse() {
  return { ok: true, status: 201, json: () => Promise.resolve(0), text: () => Promise.resolve('') };
}

function configure() {
  process.env.SUPABASE_URL = 'https://proj.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-secret';
  // Befund C2: isRateLimitConfigured() now also requires RATE_LIMIT_IP_SALT (see
  // api/_lib/rateLimit.ts) — harmless for the analytics-only tests below, and needed for the
  // 'track handler' describe's rateLimitConfigured assertion further down.
  process.env.RATE_LIMIT_IP_SALT = 'test-ip-salt';
}

beforeEach(() => {
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  vi.unstubAllGlobals();
});

describe('isAnalyticsConfigured', () => {
  it('is false unless BOTH the URL and the service key are set', () => {
    expect(isAnalyticsConfigured()).toBe(false);
    process.env.SUPABASE_URL = 'https://proj.supabase.co';
    expect(isAnalyticsConfigured()).toBe(false);
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'k';
    expect(isAnalyticsConfigured()).toBe(true);
  });
});

describe('insertEvent', () => {
  it('is inert without config: returns false and makes no network call', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(insertEvent({ event: 'check_started' })).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('drops events that are not on the allow-list (no network call)', async () => {
    configure();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await expect(insertEvent({ event: 'evil_event' })).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts to the events endpoint with service-key headers and a sanitized row', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal('fetch', fetchMock);

    const stored = await insertEvent({
      event: 'results_shown',
      visitId: 'v'.repeat(200),
      meta: { positions: 12.7, score: 'gruen', findings: 3, device: 'mobile', secret: 'nope', name: 'Max Mustermann' },
    });
    expect(stored).toBe(true);

    const [url, init] = fetchMock.mock.calls[0] as [string, { headers: Record<string, string>; body: string }];
    expect(url).toBe('https://proj.supabase.co/rest/v1/events');
    expect(init.headers.apikey).toBe('service-secret');
    expect(init.headers.authorization).toBe('Bearer service-secret');
    expect(init.headers.prefer).toBe('return=minimal');

    const rows = JSON.parse(init.body) as Array<Record<string, unknown>>;
    expect(rows).toHaveLength(1);
    const row = rows[0];
    expect(row.event).toBe('results_shown');
    expect((row.visit_id as string).length).toBe(64); // capped
    // meta whitelisted: unknown keys (secret, name) dropped, number rounded
    expect(row.meta).toEqual({ positions: 13, score: 'gruen', findings: 3, device: 'mobile' });
  });

  it('returns false when the REST call is not ok', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401, text: () => Promise.resolve('unauthorized') }));
    await expect(insertEvent({ event: 'check_started' })).resolves.toBe(false);
  });

  it('never throws when fetch rejects (fire-and-forget safe)', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network down')));
    await expect(insertEvent({ event: 'check_started' })).resolves.toBe(false);
  });
});

describe('insertError', () => {
  it('posts to the errors endpoint and truncates message/location', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal('fetch', fetchMock);

    await insertError({
      kind: 'ocr_no_positions',
      message: 'M'.repeat(1000),
      location: 'PdfUpload.runOcr',
      visitId: 'abc',
      meta: { chars: 0, aiAvailable: false, device: 'desktop' },
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, { body: string }];
    expect(url).toBe('https://proj.supabase.co/rest/v1/errors');
    const row = (JSON.parse(init.body) as Array<Record<string, unknown>>)[0];
    expect(row.kind).toBe('ocr_no_positions');
    expect((row.message as string).length).toBe(500);
    expect(row.location).toBe('PdfUpload.runOcr');
    expect(row.meta).toEqual({ chars: 0, aiAvailable: false, device: 'desktop' });
  });
});

describe('track handler', () => {
  const fromSite = (method: string, body?: unknown) =>
    ({ method, headers: { origin: 'https://nebenkosten-ninja.de' }, body }) as ApiRequest;

  it('GET reports the configured state without writing', async () => {
    const res = mockRes();
    await trackHandler({ method: 'GET', headers: {} } as ApiRequest, res);
    expect(res.body).toEqual({ configured: false, rateLimitConfigured: false });
    configure();
    const res2 = mockRes();
    await trackHandler({ method: 'GET', headers: {} } as ApiRequest, res2);
    // `configured` reads the same two Supabase env vars as `rateLimitConfigured` (one Supabase
    // project, see analytics.ts / rateLimit.ts) — rateLimitConfigured additionally requires
    // RATE_LIMIT_IP_SALT (Befund C2) — both are the deploy-time observability checks for
    // Befund 1 / Befund C2 respectively.
    expect(res2.body).toEqual({ configured: true, rateLimitConfigured: true });
  });

  it('blocks a foreign origin with 403', async () => {
    const res = mockRes();
    await trackHandler(
      { method: 'POST', headers: { origin: 'https://evil.example' }, body: { kind: 'event', event: 'check_started' } } as ApiRequest,
      res,
    );
    expect(res.statusCode).toBe(403);
  });

  it('returns 200 stored:false for an unknown event, without a DB call', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal('fetch', fetchMock);
    const res = mockRes();
    await trackHandler(fromSite('POST', { kind: 'event', event: 'nope' }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, stored: false });
    // The rate-limit bump still runs (it gates every POST), but the unknown
    // event itself never reaches the events table.
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/rest/v1/events'))).toBe(false);
  });

  it('stores a valid event and reports stored:true', async () => {
    configure();
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse()));
    const res = mockRes();
    await trackHandler(fromSite('POST', { kind: 'event', event: 'paywall_shown', visitId: 'v1', meta: { device: 'desktop' } }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, stored: true });
  });

  it('stores an error row', async () => {
    configure();
    const fetchMock = vi.fn().mockResolvedValue(okResponse());
    vi.stubGlobal('fetch', fetchMock);
    const res = mockRes();
    await trackHandler(fromSite('POST', { kind: 'error', errorKind: 'ocr_exception', message: 'boom', location: 'PdfUpload.runOcr' }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, stored: true });
    // The rate-limit bump runs first; the errors write is the last call.
    expect(fetchMock.mock.calls.at(-1)?.[0] as string).toBe('https://proj.supabase.co/rest/v1/errors');
  });

  it('returns 200 stored:false when not configured (telemetry never errors the client)', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const res = mockRes();
    await trackHandler(fromSite('POST', { kind: 'event', event: 'check_started' }), res);
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ ok: true, stored: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a wrong method with 405', async () => {
    const res = mockRes();
    await trackHandler({ method: 'DELETE', headers: {} } as ApiRequest, res);
    expect(res.statusCode).toBe(405);
  });
});

describe('ALLOWED_EVENTS', () => {
  it('contains exactly the funnel events', () => {
    expect([...ALLOWED_EVENTS].sort()).toEqual([
      'ai_fallback_used', 'check_started', 'ics_downloaded', 'image_uploaded', 'ocr_failed',
      'ocr_used', 'paywall_shown', 'pdf_uploaded', 'promo_used', 'purchase_completed',
      'results_shown', 'spreadsheet_uploaded',
    ]);
  });
});
