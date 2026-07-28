import {
  aiExtractPositionsFromImages, isAiConfigured, AiUnavailableError, MAX_IMAGE_BYTES, type ToolCallImage,
} from './_lib/ai.js';
import { isSameOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { insertError } from './_lib/analytics.js';
import { enforceRateLimit, RATE_LIMITS } from './_lib/rateLimit.js';

/** Mirrors MAX_IMAGE_PAGES in src/pdf/renderPages.ts. Duplicated rather than imported: that
 *  module is browser-only (pdfjs-dist plus canvas/DOM APIs used inside its functions), while
 *  this is a Vercel serverless function — the same reasoning that keeps MAX_IMAGE_BYTES
 *  duplicated in ai.ts instead of imported from the client. Keep in sync if either changes. */
const MAX_IMAGE_PAGES = 6;

type RawImage = { mediaType?: unknown; base64?: unknown };

function isValidImage(image: RawImage): image is ToolCallImage {
  return image.mediaType === 'image/jpeg' && typeof image.base64 === 'string' && image.base64.length > 0;
}

/**
 * POST { images: { mediaType, base64 }[] } -> AI extraction of statement positions from
 * photographed statement pages, WITHOUT a paid session. Mirrors ocr-extract.ts's free-tier
 * shape (same product decision: a statement the deterministic parser can't read should still
 * work for free users), but for photographed pages instead of OCR'd text.
 *
 * The junk pre-check that guards ocr-extract.ts (looksLikeStatement) does not apply here: on a
 * photo there is no text to look at before the paid extraction call itself runs. The per-IP
 * daily rate limit (RATE_LIMITS.vision) is therefore the ONLY cost brake on this endpoint —
 * which is exactly why its daily cap is the tightest of the AI endpoints (see rateLimit.ts).
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.vision, 'deny'))) return;
  if (!isSameOrigin(req)) {
    res.status(403).json({ error: 'forbidden' });
    return;
  }

  const body = req.body as { images?: unknown } | undefined;
  const rawImages = Array.isArray(body?.images) ? (body.images as RawImage[]) : [];
  if (rawImages.length === 0 || rawImages.length > MAX_IMAGE_PAGES || !rawImages.every(isValidImage)) {
    res.status(400).json({ error: 'invalid_images' });
    return;
  }
  const images = rawImages as ToolCallImage[];

  const totalBytes = images.reduce((sum, image) => sum + image.base64.length, 0);
  if (totalBytes > MAX_IMAGE_BYTES) {
    res.status(413).json({ error: 'images_too_large' });
    return;
  }

  if (!isAiConfigured()) {
    res.status(503).json({ error: 'ai_unavailable' });
    return;
  }

  try {
    const statement = await aiExtractPositionsFromImages(images);
    res.status(200).json(statement);
  } catch (error: unknown) {
    // The OpenAI-compatible transport throws this when images are set but no vision-capable
    // model was explicitly configured (see ai.ts) — a real "not available for this", not a
    // random failure, so it gets the same 503 isAiConfigured() would have given upfront.
    if (error instanceof AiUnavailableError) {
      res.status(503).json({ error: 'ai_unavailable' });
      return;
    }
    console.error('vision-extract failed', error);
    await insertError({
      kind: 'vision_extract_failed',
      message: error instanceof Error ? error.message : String(error),
      location: 'api/vision-extract',
    });
    res.status(500).json({ error: 'ai_failed' });
  }
}
