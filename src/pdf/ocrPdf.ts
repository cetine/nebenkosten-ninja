import type { ExtractedStatement } from './parseStatementText';
import { parseStatementText } from './parseStatementText';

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
const MAX_OCR_PAGES = 5;
/** Upscale factor when rasterising the PDF page: sharper glyphs, better OCR. */
const RENDER_SCALE = 2;

export async function ocrStatementFromPdf(
  file: File,
  onProgress?: OcrProgress,
): Promise<ExtractedStatement> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const { createWorker } = await import('tesseract.js');

  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;
  const pageCount = Math.min(doc.numPages, MAX_OCR_PAGES);

  const worker = await createWorker('deu');
  try {
    const pageTexts: string[] = [];
    for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: RENDER_SCALE });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const canvasContext = canvas.getContext('2d');
      if (!canvasContext) throw new Error('OCR_CANVAS_UNAVAILABLE');

      await page.render({ canvas, canvasContext, viewport }).promise;
      const { data: { text } } = await worker.recognize(canvas);
      pageTexts.push(text);

      // Release the page bitmap before rendering the next one (mobile memory).
      canvas.width = 0;
      canvas.height = 0;
      onProgress?.(pageNum / pageCount);
    }

    const fullText = pageTexts.join('\n');
    if (fullText.trim().length < 20) throw new Error('OCR_NO_TEXT');

    return { ...parseStatementText(fullText), rawText: fullText.slice(0, 150_000) };
  } finally {
    await worker.terminate();
  }
}
