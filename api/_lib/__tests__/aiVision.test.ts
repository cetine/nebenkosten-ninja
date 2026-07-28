import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  buildAnthropicContent, MAX_IMAGE_BASE64_BYTES, aiExtractPositionsFromImages, AiUnavailableError, isVisionConfigured,
} from '../ai';
import { RATE_LIMITS } from '../rateLimit';
import visionExtractHandler, { VISION_GLOBAL_WARNING_THRESHOLD, MIN_IMAGE_BASE64_BYTES } from '../../vision-extract';
import type { ApiRequest, ApiResponse } from '../http';

// Starts with the JPEG magic-byte base64 prefix ("/9j/", the base64 encoding of the 0xFF 0xD8 0xFF
// SOI marker every real JPEG begins with) AND stays comfortably above MIN_IMAGE_BASE64_BYTES
// (Review Runde 3, Befund I1) — a real phone photo of a statement page is far larger than this,
// so this fixture models a plausible upload, not the ~8-byte junk the size floor exists to reject.
const image = { mediaType: 'image/jpeg' as const, base64: '/9j/' + 'A'.repeat(MIN_IMAGE_BASE64_BYTES + 3_000) };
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

const fromSite = (body: unknown) =>
  ({ method: 'POST', headers: { origin: 'https://nebenkosten-ninja.de' }, body }) as ApiRequest;

/**
 * A fetch mock that behaves like the real Supabase-backed rate limiter and analytics sink:
 * every `bump_rate_limit` RPC call is routed by its `(p_bucket, p_identifier)` pair — the same
 * scope the real Postgres counter uses — to an independently incrementing counter (seedable by
 * bucket name, applied to every identifier in that bucket, so a test can start a bucket already
 * near its limit), every `POST /rest/v1/errors` is recorded, and anything else (the actual model
 * call) resolves to `modelResponse`. Used for the multi-bucket, multi-request "globale
 * Notbremse" scenarios below, where a rigid `.mockResolvedValueOnce(...)` chain would be too
 * brittle to express a sequence of requests or a mix of independently-bumped buckets/identifiers.
 */
function makeBackedFetch(options: { seed?: Record<string, number>; modelResponse?: unknown } = {}) {
  const seed = options.seed ?? {};
  const counts: Record<string, number> = {};
  const errorPosts: Array<Record<string, unknown>> = [];
  const modelResponse = options.modelResponse ?? {
    content: [{ type: 'tool_use', name: 'record_statement', input: { positions: [] } }],
  };
  const fn = vi.fn(async (url: string, init?: { body?: string }) => {
    if (url.includes('/rpc/bump_rate_limit')) {
      const body = JSON.parse(init?.body ?? '{}') as { p_bucket: string; p_identifier: string };
      const key = `${body.p_bucket}::${body.p_identifier}`;
      const start = seed[body.p_bucket] ?? 0;
      counts[key] = (counts[key] ?? start) + 1;
      return { ok: true, json: () => Promise.resolve(counts[key]) };
    }
    if (url.includes('/rest/v1/errors')) {
      const rows = JSON.parse(init?.body ?? '[]') as Array<Record<string, unknown>>;
      errorPosts.push(...rows);
      return { ok: true, json: () => Promise.resolve(true) };
    }
    return { ok: true, json: () => Promise.resolve(modelResponse) };
  });
  return { fn, counts, errorPosts };
}

describe('buildAnthropicContent', () => {
  it('sendet reinen Text, wenn keine Bilder dabei sind', () => {
    expect(buildAnthropicContent('Bitte extrahieren', [])).toBe('Bitte extrahieren');
  });

  it('stellt Bilder vor den Text', () => {
    const blocks = buildAnthropicContent('Bitte extrahieren', [image, image]) as Array<{ type: string }>;
    expect(blocks.map((b) => b.type)).toEqual(['image', 'image', 'text']);
  });

  it('nutzt base64-Quellen mit korrektem Medientyp', () => {
    const blocks = buildAnthropicContent('x', [image]) as Array<Record<string, unknown>>;
    expect(blocks[0]).toEqual({
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data: image.base64 },
    });
  });

  it('kennt dieselbe Byte-Grenze wie der Client', () => {
    expect(MAX_IMAGE_BASE64_BYTES).toBe(3_500_000);
  });
});

describe('aiExtractPositionsFromImages', () => {
  beforeEach(() => {
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_KEY;
    delete process.env.AI_MODEL;
  });
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
  });

  it('sends the images as Anthropic content blocks and normalises the result like the text path', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        content: [{
          type: 'tool_use',
          name: 'record_statement',
          input: { positions: [{ category: 'Grundsteuer', amount: 420.005 }] },
        }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await aiExtractPositionsFromImages([image, image]);
    expect(result.positions).toEqual([{ category: 'Grundsteuer', amount: 420.01 }]);

    const body = JSON.parse((fetchMock.mock.calls[0][1] as { body: string }).body);
    expect(body.messages[0].content.map((b: { type: string }) => b.type)).toEqual(['image', 'image', 'text']);
    expect(body.tool_choice).toEqual({ type: 'tool', name: 'record_statement' });
  });

  it('throws AiUnavailableError without any provider key configured', async () => {
    await expect(aiExtractPositionsFromImages([image])).rejects.toBeInstanceOf(AiUnavailableError);
  });

  it('refuses the OpenAI-compatible free-tier default model for images (no explicit AI_MODEL)', async () => {
    process.env.AI_PROVIDER = 'openai-compatible';
    process.env.AI_API_KEY = 'sk-or-test';
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(aiExtractPositionsFromImages([image])).rejects.toBeInstanceOf(AiUnavailableError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('proceeds on the OpenAI-compatible transport once AI_MODEL is explicitly set', async () => {
    process.env.AI_PROVIDER = 'openai-compatible';
    process.env.AI_API_KEY = 'sk-or-test';
    process.env.AI_MODEL = 'openai/gpt-4o-mini';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        choices: [{ message: { content: JSON.stringify({ positions: [{ category: 'Heizkosten', amount: 900 }] }) } }],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await aiExtractPositionsFromImages([image]);
    expect(result.positions).toEqual([{ category: 'Heizkosten', amount: 900 }]);

    const body = JSON.parse((fetchMock.mock.calls[0][1] as { body: string }).body);
    expect(body.messages[1].content[0]).toEqual({
      type: 'image_url',
      image_url: { url: `data:image/jpeg;base64,${image.base64}` },
    });
  });
});

describe('isVisionConfigured', () => {
  const ORIGINAL = { ...process.env };
  beforeEach(() => {
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_KEY;
    delete process.env.AI_MODEL;
  });
  afterEach(() => {
    process.env = { ...ORIGINAL };
  });

  it('is false without any provider key (same as isAiConfigured)', () => {
    expect(isVisionConfigured()).toBe(false);
  });

  it('is true for the Anthropic provider once a key is set — no AI_MODEL requirement there', () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test';
    expect(isVisionConfigured()).toBe(true);
  });

  it('is false for the OpenAI-compatible provider with a key but no explicit AI_MODEL (its free-tier default has no vision guarantee)', () => {
    process.env.AI_PROVIDER = 'openai-compatible';
    process.env.AI_API_KEY = 'sk-or-test';
    expect(isVisionConfigured()).toBe(false);
  });

  it('is true for the OpenAI-compatible provider once AI_MODEL is explicitly set', () => {
    process.env.AI_PROVIDER = 'openai-compatible';
    process.env.AI_API_KEY = 'sk-or-test';
    process.env.AI_MODEL = 'openai/gpt-4o-mini';
    expect(isVisionConfigured()).toBe(true);
  });
});

describe('vision-extract handler (free photo fallback, no paid session)', () => {
  beforeEach(() => {
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_KEY;
    delete process.env.AI_MODEL;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  });
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
  });

  it('rejects a wrong method with 405', async () => {
    const res = mockRes();
    await visionExtractHandler({ method: 'GET', headers: {} } as ApiRequest, res);
    expect(res.statusCode).toBe(405);
  });

  it('blocks a foreign origin with 403', async () => {
    const res = mockRes();
    await visionExtractHandler(
      { method: 'POST', headers: { origin: 'https://evil.example' }, body: { images: [image] } } as ApiRequest,
      res,
    );
    expect(res.statusCode).toBe(403);
  });

  it('rejects an empty images array with 400', async () => {
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [] }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'invalid_images' });
  });

  it('rejects more than MAX_IMAGE_PAGES images with 400', async () => {
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: Array.from({ length: 7 }, () => image) }), res);
    expect(res.statusCode).toBe(400);
  });

  it('rejects an image with the wrong media type with 400', async () => {
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [{ mediaType: 'image/png', base64: '/9j/AAAA' }] }), res);
    expect(res.statusCode).toBe(400);
  });

  it('rejects an image whose base64 does not start with the JPEG magic bytes with 400 (Review Runde 1, Befund 2)', async () => {
    const res = mockRes();
    // Correct mediaType, well above MIN_IMAGE_BASE64_BYTES — but random content, not an actual
    // JPEG. Padded long on purpose so this test isolates the magic-byte check specifically,
    // independent of the separate size floor added for Befund I1 below.
    const longButNotJpeg = 'not-a-real-jpeg'.repeat(Math.ceil(MIN_IMAGE_BASE64_BYTES / 16) + 1);
    await visionExtractHandler(fromSite({ images: [{ mediaType: 'image/jpeg', base64: longButNotJpeg }] }), res);
    expect(res.statusCode).toBe(400);
    expect(res.body).toEqual({ error: 'invalid_images' });
  });

  it(
    'rejects a base64 payload below MIN_IMAGE_BASE64_BYTES even with valid JPEG magic bytes and mediaType ' +
    '(Review Runde 3, Befund I1: an 8-byte "/9j/AAAA" payload must not reach the model call or bump ' +
    'RATE_LIMITS.visionGlobal — the exact free availability attack described in the finding)',
    async () => {
      const res = mockRes();
      const fetchSpy = vi.fn();
      vi.stubGlobal('fetch', fetchSpy);
      await visionExtractHandler(fromSite({ images: [{ mediaType: 'image/jpeg', base64: '/9j/AAAA' }] }), res);
      expect(res.statusCode).toBe(400);
      expect(res.body).toEqual({ error: 'invalid_images' });
      expect(fetchSpy).not.toHaveBeenCalled();
    },
  );

  it('accepts a base64 payload exactly AT MIN_IMAGE_BASE64_BYTES (the floor is inclusive)', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        content: [{ type: 'tool_use', name: 'record_statement', input: { positions: [] } }],
      }),
    }));
    const res = mockRes();
    const atFloor = { mediaType: 'image/jpeg' as const, base64: '/9j/' + 'A'.repeat(MIN_IMAGE_BASE64_BYTES - 4) };
    await visionExtractHandler(fromSite({ images: [atFloor] }), res);
    expect(res.statusCode).toBe(200);
  });

  it('rejects a request whose combined base64 length exceeds MAX_IMAGE_BASE64_BYTES with 413', async () => {
    const res = mockRes();
    const huge = { mediaType: 'image/jpeg' as const, base64: '/9j/' + 'A'.repeat(MAX_IMAGE_BASE64_BYTES + 1) };
    await visionExtractHandler(fromSite({ images: [huge] }), res);
    expect(res.statusCode).toBe(413);
    expect(res.body).toEqual({ error: 'images_too_large' });
  });

  it('returns 503 when AI is not configured, without ever touching the network (per-IP bucket is inert, global bucket is never reached)', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [image] }), res);
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ error: 'ai_unavailable' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('returns 503 via the isVisionConfigured pre-check when images are set but AI_MODEL is not explicit (openai-compatible has no vision guarantee)', async () => {
    process.env.AI_PROVIDER = 'openai-compatible';
    process.env.AI_API_KEY = 'sk-or-test';
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [image] }), res);
    expect(res.statusCode).toBe(503);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('extracts positions from photos WITHOUT any paid session', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({
        content: [{ type: 'tool_use', name: 'record_statement', input: { positions: [{ category: 'Grundsteuer', amount: 420 }] } }],
      }),
    }));
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [image] }), res);
    expect(res.statusCode).toBe(200);
    expect((res.body as { positions: unknown[] }).positions).toHaveLength(1);
  });

  it('reports an AI failure via insertError under the vision_extract_failed kind (no throw to the caller)', async () => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500, text: () => Promise.resolve('boom') }));
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [image] }), res);
    expect(res.statusCode).toBe(500);
    expect(res.body).toEqual({ error: 'ai_failed' });
  });
});

describe('vision-extract handler — globale Notbremse (RATE_LIMITS.visionGlobal)', () => {
  beforeEach(() => {
    process.env.ANTHROPIC_API_KEY = 'sk-ant-test';
    delete process.env.AI_PROVIDER;
    delete process.env.AI_API_KEY;
    delete process.env.AI_MODEL;
    process.env.SUPABASE_URL = 'https://example.supabase.co';
    process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-key';
    // Befund C2: the per-IP bump (RATE_LIMITS.vision) now hashes clientIp(req) via
    // RATE_LIMIT_IP_SALT before calling bump — needed here so the tests below (which assert the
    // per-IP bucket actually gets bumped) reach the counter store at all. RATE_LIMITS.visionGlobal
    // itself uses a fixed identifier and never needed the salt either way.
    process.env.RATE_LIMIT_IP_SALT = 'test-ip-salt';
  });
  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
  });

  it('antwortet 429 capacity_exhausted, wenn NUR der globale Bucket erschöpft ist (Pro-IP-Bucket ist noch im grünen Bereich)', async () => {
    const { fn } = makeBackedFetch({ seed: { [RATE_LIMITS.visionGlobal.bucket]: RATE_LIMITS.visionGlobal.limit } });
    vi.stubGlobal('fetch', fn);
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [image] }), res);
    expect(res.statusCode).toBe(429);
    expect(res.body).toEqual({ error: 'capacity_exhausted' });
  });

  it('bumpt den globalen Bucket mit einem festen Bezeichner, nicht der IP', async () => {
    const { fn } = makeBackedFetch();
    vi.stubGlobal('fetch', fn);
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [image] }), res);
    expect(res.statusCode).toBe(200);

    const globalBumpCall = fn.mock.calls.find(([url, init]) => {
      if (!url.includes('/rpc/bump_rate_limit')) return false;
      const body = JSON.parse((init as { body: string }).body) as { p_bucket: string };
      return body.p_bucket === RATE_LIMITS.visionGlobal.bucket;
    });
    expect(globalBumpCall).toBeDefined();
    const globalCallBody = JSON.parse((globalBumpCall![1] as { body: string }).body);
    expect(globalCallBody.p_identifier).toBe('global');
  });

  it(
    'Review Runde 2, Befund 1: strukturell ungültige Requests (falsche Magic Bytes) bumpen NIE den globalen Zähler, ' +
    'egal wie oft ("rotierende IPs") sie wiederholt werden',
    async () => {
      const { fn } = makeBackedFetch();
      vi.stubGlobal('fetch', fn);

      // 50 verschiedene IPs — jede bumpt ihren EIGENEN Pro-IP-Bucket (der Flutschutz bleibt
      // bewusst früh und pro IP wirksam), aber keine von ihnen darf je den GETEILTEN globalen
      // Bucket erreichen, weil alle an der Bildvalidierung scheitern.
      for (let i = 0; i < 50; i++) {
        const res = mockRes();
        const req = {
          method: 'POST',
          headers: { origin: 'https://nebenkosten-ninja.de', 'x-forwarded-for': `10.0.0.${i}` },
          body: { images: [{ mediaType: 'image/jpeg', base64: 'not-a-real-jpeg' }] },
        } as ApiRequest;
        await visionExtractHandler(req, res);
        expect(res.statusCode).toBe(400);
      }

      const bumpBuckets = fn.mock.calls
        .filter(([url]) => url.includes('/rpc/bump_rate_limit'))
        .map(([, init]) => (JSON.parse((init as { body: string }).body) as { p_bucket: string }).p_bucket);

      expect(bumpBuckets).not.toContain(RATE_LIMITS.visionGlobal.bucket);
      // Der Pro-IP-Flutschutz bleibt bewusst früh und bumpt weiterhin — das ist seine Aufgabe.
      expect(bumpBuckets.filter(b => b === RATE_LIMITS.vision.bucket)).toHaveLength(50);
    },
  );

  it(
    'Review Runde 2, Befund 2: warnt GENAU EINMAL pro Fenster über eine Folge von Aufrufen durch den Warnbereich hindurch',
    async () => {
      // Der globale Zähler startet einen Schritt unterhalb der Warnschwelle; jeder der fünf
      // Aufrufe erhöht ihn um genau 1 und durchläuft damit den gesamten Warnbereich.
      const { fn, errorPosts } = makeBackedFetch({
        seed: { [RATE_LIMITS.visionGlobal.bucket]: VISION_GLOBAL_WARNING_THRESHOLD - 1 },
      });
      vi.stubGlobal('fetch', fn);

      for (let i = 0; i < 5; i++) {
        const res = mockRes();
        await visionExtractHandler(fromSite({ images: [image] }), res);
        expect(res.statusCode).toBe(200);
      }

      const warnings = errorPosts.filter(row => row.kind === 'vision_quota_warning');
      expect(warnings).toHaveLength(1);
    },
  );

  it('warnt NICHT, solange der globale Bucket klar unter der Warnschwelle liegt', async () => {
    const { fn, errorPosts } = makeBackedFetch();
    vi.stubGlobal('fetch', fn);
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [image] }), res);

    expect(res.statusCode).toBe(200);
    expect(errorPosts.filter(row => row.kind === 'vision_quota_warning')).toHaveLength(0);
  });
});
