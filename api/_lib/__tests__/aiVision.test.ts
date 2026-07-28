import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { buildAnthropicContent, MAX_IMAGE_BYTES, aiExtractPositionsFromImages, AiUnavailableError } from '../ai';

const image = { mediaType: 'image/jpeg' as const, base64: 'AAAA' };
const ORIGINAL_ENV = { ...process.env };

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
