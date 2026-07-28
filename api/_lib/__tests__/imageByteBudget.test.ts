/**
 * Fix-Review Befund 1: the client (src/pdf/renderPages.ts) and the server (api/_lib/ai.ts) used
 * to measure the same nominal budget (3,500,000) in different units — the client compared
 * *decoded* image bytes, the server compared *base64 character* count (~33% larger for the same
 * image). This test cross-checks both sides' actual budget functions against the SAME
 * constructed base64 payloads, so a future regression that reintroduces a unit mismatch fails
 * here — not just a comparison of the literal constant value (that alone previously passed even
 * though the two sides disagreed, since both constants happened to equal 3_500_000).
 */
import { describe, expect, it } from 'vitest';
import { fitsBudget, MAX_TOTAL_IMAGE_BASE64_BYTES, type PageImage } from '../../../src/pdf/renderPages';
import { fitsImageByteBudget, MAX_IMAGE_BASE64_BYTES, type ToolCallImage } from '../ai';

function clientImage(base64: string): PageImage {
  return { dataUrl: `data:image/jpeg;base64,${base64}`, base64Bytes: base64.length };
}

function serverImage(base64: string): ToolCallImage {
  return { mediaType: 'image/jpeg', base64 };
}

describe('Byte-Budget-Gleichlauf zwischen Client und Server (Befund 1)', () => {
  it('beide Seiten kennen denselben Grenzwert', () => {
    expect(MAX_IMAGE_BASE64_BYTES).toBe(MAX_TOTAL_IMAGE_BASE64_BYTES);
  });

  it('ein Payload exakt an der Grenze ist für BEIDE Seiten konform', () => {
    const base64 = 'A'.repeat(MAX_TOTAL_IMAGE_BASE64_BYTES);
    expect(fitsBudget([clientImage(base64)])).toBe(true);
    expect(fitsImageByteBudget([serverImage(base64)])).toBe(true);
  });

  it('ein Payload ein Byte über der Grenze wird von BEIDEN Seiten abgelehnt', () => {
    const base64 = 'A'.repeat(MAX_TOTAL_IMAGE_BASE64_BYTES + 1);
    expect(fitsBudget([clientImage(base64)])).toBe(false);
    expect(fitsImageByteBudget([serverImage(base64)])).toBe(false);
  });

  it('mehrere Bilder: dieselbe Summe ergibt auf beiden Seiten dasselbe Verdikt', () => {
    const perImage = Math.floor(MAX_TOTAL_IMAGE_BASE64_BYTES / 3);
    const base64Values = [perImage, perImage, perImage].map(n => 'A'.repeat(n));

    const clientVerdict = fitsBudget(base64Values.map(clientImage));
    const serverVerdict = fitsImageByteBudget(base64Values.map(serverImage));
    expect(clientVerdict).toBe(serverVerdict);
    expect(clientVerdict).toBe(true);

    // Ein Payload, das die Summe klar über die Grenze hebt, muss auf BEIDEN Seiten kippen.
    const overBudget = [...base64Values.slice(0, 2), 'A'.repeat(perImage + 1000)];
    expect(fitsBudget(overBudget.map(clientImage))).toBe(false);
    expect(fitsImageByteBudget(overBudget.map(serverImage))).toBe(false);
  });

  it('regressionsfest gegen den ursprünglichen Fehler: ein Payload mit ~4,667 MB Base64 (die alte Client-Grenze für 3,5 MB DEKODIERTE Bytes) wird jetzt von BEIDEN Seiten konsistent abgelehnt', () => {
    // 3.5M decoded bytes used to correspond to ~4.667M base64 chars under the old (buggy)
    // client math (base64Length * 3/4 <= 3.5M  =>  base64Length <= 3.5M * 4/3). That base64
    // length must now be rejected by both sides, since both measure base64 bytes directly.
    const oldClientLimitInBase64Chars = Math.ceil((MAX_TOTAL_IMAGE_BASE64_BYTES * 4) / 3);
    const base64 = 'A'.repeat(oldClientLimitInBase64Chars);
    expect(fitsBudget([clientImage(base64)])).toBe(false);
    expect(fitsImageByteBudget([serverImage(base64)])).toBe(false);
  });
});
