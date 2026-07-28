import type { PDFPageProxy } from 'pdfjs-dist';

/**
 * Shared page-rendering helpers for anything that turns a PDF page or a
 * photographed statement into an in-browser image: on-device OCR
 * (ocrPdf.ts, which feeds canvases straight to tesseract.js) and the
 * image-upload path that a later step wires up to send JPEGs to a vision
 * model. Only the OCR path existed until now; extracting its render loop
 * here lets both reuse the exact same canvas-scaling behaviour instead of
 * drifting apart.
 *
 * The byte budget below (fitsBudget, JPEG_QUALITY_STEPS) is new: the OCR
 * path never needed one because only recognised *text* ever left the
 * device, never the image bytes themselves.
 */

/** Longest canvas side in px. Small pages/photos upscale toward this for
 *  legibility (up to 2x); large scanner pages or high-megapixel photos
 *  downscale to it, so the canvas never exceeds mobile browser limits
 *  (Safari caps canvas area hard). Unchanged from the original OCR-only
 *  constant — same value, same formula, now shared. */
export const MAX_CANVAS_DIM = 2200;

/** A single rendered page or photo, JPEG-encoded and ready to leave the
 *  device. `base64Bytes` is the length, in bytes, of the base64-encoded
 *  string alone (the part after the data-URL's comma) — every character in
 *  the base64 alphabet (A–Z a–z 0–9 + / =) is a single ASCII byte, so this
 *  is also exactly what goes over the wire for that image's `base64` field
 *  once it's sent as JSON (see runVisionExtract in src/payment/client.ts,
 *  which slices the same substring off the data URL and sends it as-is).
 *  Deliberately NOT the decoded/raw image byte count — that number is ~25%
 *  smaller and was the source of a client/server budget mismatch (see
 *  api/_lib/ai.ts's MAX_IMAGE_BASE64_BYTES doc comment). */
export type PageImage = { dataUrl: string; base64Bytes: number };

/** Scanned statements and photographed pages rarely exceed this many;
 *  caps render time, memory, and (for the upload path) request size.
 *  Same value the OCR path has always capped at. */
export const MAX_IMAGE_PAGES = 6;

/** Conservative ceiling for the combined *base64* byte length of all page
 *  images in a single request (see PageImage's doc comment for why base64
 *  bytes, not decoded image bytes, is the right unit — it's what actually
 *  crosses the wire). Mirrored server-side by MAX_IMAGE_BASE64_BYTES in
 *  api/_lib/ai.ts, verified equal by api/_lib/__tests__/imageByteBudget.test.ts.
 *  With this cap and up to MAX_IMAGE_PAGES images, the JSON body
 *  (`{"images":[{"mediaType":"image/jpeg","base64":"…"},…]}`) stays at
 *  MAX_TOTAL_IMAGE_BASE64_BYTES + a few hundred bytes of structural JSON
 *  overhead — comfortably under common serverless body-size limits (e.g.
 *  Vercel's ~4.5 MB), with roughly 1 MB of margin. See the exact figures in
 *  .superpowers/sdd/2026-07-28-handyfoto-delta/task-4-report.md. */
export const MAX_TOTAL_IMAGE_BASE64_BYTES = 3_500_000;

/** Descending JPEG quality steps tried in order until the page set fits
 *  MAX_TOTAL_IMAGE_BASE64_BYTES. */
export const JPEG_QUALITY_STEPS = [0.82, 0.7, 0.6] as const;

/** True if the given page images together fit the page-count and byte
 *  budget for a single upload request. */
export function fitsBudget(images: PageImage[]): boolean {
  if (images.length > MAX_IMAGE_PAGES) return false;
  const totalBase64Bytes = images.reduce((sum, image) => sum + image.base64Bytes, 0);
  return totalBase64Bytes <= MAX_TOTAL_IMAGE_BASE64_BYTES;
}

/** Encodes a canvas as a JPEG data URL and reports the base64 byte length
 *  (see PageImage's doc comment) so callers can check it against the
 *  budget. */
export function encodeCanvas(canvas: HTMLCanvasElement, quality: number): PageImage {
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64Bytes = dataUrl.length - (dataUrl.indexOf(',') + 1);
  return { dataUrl, base64Bytes };
}

/**
 * Renders one pdf.js page onto a fresh canvas, scaled per MAX_CANVAS_DIM —
 * exactly the formula the OCR path has always used: upscale up to 2x for
 * small pages (legibility), downscale large ones to stay within mobile
 * canvas limits. Caller is responsible for releasing the canvas
 * (`canvas.width = canvas.height = 0`) once done with it.
 */
export async function renderPageToCanvas(page: PDFPageProxy): Promise<HTMLCanvasElement> {
  const base = page.getViewport({ scale: 1 });
  const scale = Math.min(2, MAX_CANVAS_DIM / Math.max(base.width, base.height));
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  // pdfjs v6: pass the canvas itself (it manages its own 2D context).
  // Passing BOTH canvas and canvasContext is invalid and TypeErrors on
  // some real PDFs.
  await page.render({ canvas, viewport }).promise;
  return canvas;
}

/**
 * Renders up to MAX_IMAGE_PAGES pages of a PDF into budget-fitting JPEGs,
 * trying each quality step in turn until the whole set fits
 * MAX_TOTAL_IMAGE_BASE64_BYTES. If even the lowest quality step doesn't fit, the
 * lowest-quality attempt is returned anyway — the caller checks
 * `fitsBudget` before using the result.
 */
export async function renderPdfPagesToImages(file: File): Promise<PageImage[]> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;
  const pageCount = Math.min(doc.numPages, MAX_IMAGE_PAGES);

  const canvases: HTMLCanvasElement[] = [];
  for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
    const page = await doc.getPage(pageNum);
    canvases.push(await renderPageToCanvas(page));
  }

  try {
    let images = canvases.map(canvas => encodeCanvas(canvas, JPEG_QUALITY_STEPS[0]));
    for (const quality of JPEG_QUALITY_STEPS.slice(1)) {
      if (fitsBudget(images)) break;
      images = canvases.map(canvas => encodeCanvas(canvas, quality));
    }
    return images;
  } finally {
    for (const canvas of canvases) {
      canvas.width = 0;
      canvas.height = 0;
    }
  }
}

/**
 * Decodes a photographed statement page into a single budget-fitting JPEG
 * PageImage, using the same MAX_CANVAS_DIM scaling as the PDF render path.
 * `imageOrientation: 'from-image'` is passed explicitly (rather than
 * relying on the browser default) so portrait phone photos — which store
 * pixel data landscape plus an EXIF rotation flag — come out upright
 * instead of sideways.
 *
 * Throws an Error with message IMAGE_DECODE_FAILED if the browser can't
 * decode the file — the expected outcome for genuine HEIC/HEIF in Chrome
 * and Firefox (neither ships a HEIC codec; only Safari, via the OS, can
 * decode it). A later step catches this and turns it into the specific
 * "send it as JPG" message instead of a generic failure.
 */
export async function imageFileToPageImage(file: File): Promise<PageImage> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('IMAGE_DECODE_FAILED');
  }

  try {
    const scale = Math.min(2, MAX_CANVAS_DIM / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(bitmap.width * scale);
    canvas.height = Math.floor(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('IMAGE_DECODE_FAILED');
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    try {
      let image = encodeCanvas(canvas, JPEG_QUALITY_STEPS[0]);
      for (const quality of JPEG_QUALITY_STEPS.slice(1)) {
        if (fitsBudget([image])) break;
        image = encodeCanvas(canvas, quality);
      }
      return image;
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    bitmap.close();
  }
}
