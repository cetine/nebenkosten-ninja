import type { ExtractedStatement } from './parseStatementText';
import { parseStatementText } from './parseStatementText';
// Shared with the server (api/_lib/ai.ts, via statementLimits.ts) — see
// extractPdf.ts for why the client cap must match the server's rejection
// threshold exactly.
import { MAX_STATEMENT_CHARS } from '../../api/_lib/statementLimits';

/**
 * OCR fallback for scanned / photographed statements that have no text layer
 * (the case where extractPdf throws NO_TEXT). Everything runs in the browser:
 * pdfjs renders each page to a canvas, tesseract.js (WASM) reads the image, and
 * the existing statement parser fills the form. The user's file never leaves the
 * device; only the generic OCR engine + German model are fetched (software, not
 * user data), so the privacy promise holds.
 *
 * Heavy (engine + language model, a few seconds per page on mobile), so this is
 * lazy-loaded and only invoked on explicit opt-in.
 */

/** Reports progress as a 0..1 fraction so the UI can show a determinate bar. */
export type OcrProgress = (fraction: number) => void;

/** Scanned statements are rarely longer than this; caps time and memory. */
const MAX_OCR_PAGES = 6;
/** Longest canvas side in px. Small pages upscale toward this for legible OCR;
 *  scanner PDFs whose page equals the full 300-dpi image downscale to it, so the
 *  canvas never exceeds mobile browser limits (Safari caps canvas area hard). */
const MAX_CANVAS_DIM = 2200;
/** Smaller "fast" German model (a few MB vs ~15-30 MB for the default): far more
 *  reliable to fetch on mobile connections, accuracy is fine for printed text. */
const LANG_PATH = 'https://tessdata.projectnaptha.com/4.0.0_fast';

/**
 * pdf.js v6 calls Map/WeakMap.prototype.getOrInsertComputed (a TC39 proposal not
 * yet in browsers) on real-PDF render paths (e.g. its private #objs map), but this
 * build does not reliably ship the polyfill, so those PDFs throw
 * "getOrInsertComputed is not a function". Provide the standard implementation.
 */
function ensureGetOrInsertComputed(): void {
  const patch = (proto: object): void => {
    if (typeof (proto as { getOrInsertComputed?: unknown }).getOrInsertComputed === 'function') return;
    Object.defineProperty(proto, 'getOrInsertComputed', {
      value(
        this: { has(k: unknown): boolean; get(k: unknown): unknown; set(k: unknown, v: unknown): unknown },
        key: unknown,
        compute: (k: unknown) => unknown,
      ) {
        if (this.has(key)) return this.get(key);
        const value = compute(key);
        this.set(key, value);
        return value;
      },
      writable: true,
      configurable: true,
      enumerable: false,
    });
  };
  patch(Map.prototype);
  patch(WeakMap.prototype);
}

export async function ocrStatementFromPdf(
  file: File,
  onProgress?: OcrProgress,
  onDebug?: (info: string) => void,
): Promise<ExtractedStatement> {
  ensureGetOrInsertComputed();
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const { createWorker } = await import('tesseract.js');

  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;
  const pageCount = Math.min(doc.numPages, MAX_OCR_PAGES);

  const worker = await createWorker('deu', 1, { langPath: LANG_PATH });
  try {
    const pageTexts: string[] = [];
    const diag: string[] = [`p=${doc.numPages}/${pageCount}`];
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      try {
        const page = await doc.getPage(pageNum);
        const base = page.getViewport({ scale: 1 });
        // Cap the long side so huge scanner pages stay within mobile canvas
        // limits; small pages still upscale (up to 2x) for legibility.
        const scale = Math.min(2, MAX_CANVAS_DIM / Math.max(base.width, base.height));
        const viewport = page.getViewport({ scale });
        const w = Math.floor(viewport.width);
        const h = Math.floor(viewport.height);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        // pdfjs v6: pass the canvas itself (it manages its own 2D context).
        // Passing BOTH canvas and canvasContext is invalid and TypeErrors on
        // some real PDFs.
        await page.render({ canvas, viewport }).promise;
        const { data: { text } } = await worker.recognize(canvas);
        pageTexts.push(text);
        diag.push(`${pageNum}:${text.trim().length}c@${w}x${h}`);
        // Release the page bitmap before the next one (mobile memory).
        canvas.width = 0;
        canvas.height = 0;
      } catch (pageError: unknown) {
        // One unreadable page must not abort the whole document.
        const info = pageError instanceof Error ? `${pageError.name}:${pageError.message.slice(0, 45)}` : 'err';
        diag.push(`${pageNum}:ERR:${info}`);
        console.error(`OCR page ${pageNum} failed`, pageError);
      }
      onProgress?.(pageNum / pageCount);
    }
    onDebug?.(diag.join(' '));

    // Return whatever was read; the caller turns an empty result into a plain
    // "please enter manually" prompt rather than a hard error.
    const fullText = pageTexts.join('\n');
    return { ...parseStatementText(fullText), rawText: fullText.slice(0, MAX_STATEMENT_CHARS) };
  } finally {
    await worker.terminate();
  }
}
