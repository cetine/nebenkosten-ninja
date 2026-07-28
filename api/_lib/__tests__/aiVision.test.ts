import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { buildAnthropicContent, MAX_IMAGE_BYTES, aiExtractPositionsFromImages, AiUnavailableError } from '../ai';
import visionExtractHandler from '../../vision-extract';
import type { ApiRequest, ApiResponse } from '../http';

const image = { mediaType: 'image/jpeg' as const, base64: 'AAAA' };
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
      source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' },
    });
  });

  it('kennt dieselbe Byte-Grenze wie der Client', () => {
    expect(MAX_IMAGE_BYTES).toBe(3_500_000);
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
      image_url: { url: 'data:image/jpeg;base64,AAAA' },
    });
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
    await visionExtractHandler(fromSite({ images: [{ mediaType: 'image/png', base64: 'AAAA' }] }), res);
    expect(res.statusCode).toBe(400);
  });

  it('rejects a request whose combined base64 length exceeds MAX_IMAGE_BYTES with 413', async () => {
    const res = mockRes();
    const huge = { mediaType: 'image/jpeg' as const, base64: 'A'.repeat(MAX_IMAGE_BYTES + 1) };
    await visionExtractHandler(fromSite({ images: [huge] }), res);
    expect(res.statusCode).toBe(413);
    expect(res.body).toEqual({ error: 'images_too_large' });
  });

  it('returns 503 when AI is not configured', async () => {
    const res = mockRes();
    await visionExtractHandler(fromSite({ images: [image] }), res);
    expect(res.statusCode).toBe(503);
    expect(res.body).toEqual({ error: 'ai_unavailable' });
  });

  it('returns 503 (not a generic 500) when the OpenAI-compatible transport refuses images without an explicit AI_MODEL', async () => {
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
