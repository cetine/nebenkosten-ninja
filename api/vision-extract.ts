import {
  aiExtractPositionsFromImages, isAiConfigured, AiUnavailableError, fitsImageByteBudget, type ToolCallImage,
} from './_lib/ai.js';
import { isSameOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { insertError } from './_lib/analytics.js';
import { enforceRateLimit, RATE_LIMITS, GLOBAL_RATE_LIMIT_IDENTIFIER } from './_lib/rateLimit.js';

/** Mirrors MAX_IMAGE_PAGES in src/pdf/renderPages.ts. Duplicated rather than imported: that
 *  module is browser-only (pdfjs-dist plus canvas/DOM APIs used inside its functions), while
 *  this is a Vercel serverless function — the same reasoning that keeps MAX_IMAGE_BASE64_BYTES
 *  duplicated in ai.ts instead of imported from the client. Keep in sync if either changes. */
const MAX_IMAGE_PAGES = 6;

/** Review Zusatz (Controller-Entscheidung): the per-IP limit (RATE_LIMITS.vision) only caps
 *  cost per IP identity — an attacker with rotating IPs can re-earn it indefinitely (see the
 *  cost math in task-4-report.md). This is a second, IP-independent emergency brake shared by
 *  every caller. Sized as a worst-case backstop (~250 calls/day, low double-digit euros even at
 *  full six-page calls), not expected normal traffic — a niche tool sees nowhere near this. */
const VISION_GLOBAL_WARNING_THRESHOLD = Math.ceil(RATE_LIMITS.visionGlobal.limit * 2 / 3);

type RawImage = { mediaType?: unknown; base64?: unknown };

/** Base64 encoding of the JPEG SOI marker (bytes 0xFF 0xD8 0xFF) — every real JPEG, and
 *  therefore every image src/pdf/renderPages.ts's canvas.toDataURL('image/jpeg', …) ever
 *  produces, starts with this fixed four-character prefix. Cheap to check and catches garbage
 *  before it reaches the model call (Befund 2). */
function looksLikeJpeg(base64: string): boolean {
  return base64.startsWith('/9j/');
}

function isValidImage(image: RawImage): image is ToolCallImage {
  return (
    image.mediaType === 'image/jpeg'
    && typeof image.base64 === 'string'
    && image.base64.length > 0
    && looksLikeJpeg(image.base64)
  );
}

/**
 * POST { images: { mediaType, base64 }[] } -> AI extraction of statement positions from
 * photographed statement pages, WITHOUT a paid session. Mirrors ocr-extract.ts's free-tier
 * shape (same product decision: a statement the deterministic parser can't read should still
 * work for free users), but for photographed pages instead of OCR'd text.
 *
 * The junk pre-check that guards ocr-extract.ts (looksLikeStatement) does not apply here: on a
 * photo there is no text to look at before the paid extraction call itself runs. Two rate
 * limits are therefore the cost brake on this endpoint: RATE_LIMITS.vision (per IP — the
 * tightest daily cap of the AI endpoints) and RATE_LIMITS.visionGlobal (shared across every
 * caller, regardless of IP — an emergency brake against a rotating-IP attacker re-earning the
 * per-IP budget indefinitely; see task-4-report.md for the cost math behind both numbers).
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.vision, 'deny'))) return;
  if (!(await enforceRateLimit(
    req, res, RATE_LIMITS.visionGlobal, 'deny', undefined,
    {
      identifier: GLOBAL_RATE_LIMIT_IDENTIFIER,
      // Distinct from the per-IP 429's 'rate_limited': the client shows an honest, distinct
      // message for "the whole service paused for today", not the per-user "you already did
      // this several times today" text, which would be dishonest on someone's first attempt.
      errorCode: 'capacity_exhausted',
      // Warn well before the hard cutoff (over the existing error telemetry) so a human can
      // react before real first-time users hit the wall — a cap with no advance warning only
      // trades a cost risk for an availability risk.
      onCount: count => {
        if (count >= VISION_GLOBAL_WARNING_THRESHOLD && count <= RATE_LIMITS.visionGlobal.limit) {
          void insertError({
            kind: 'vision_quota_warning',
            message: `${count}/${RATE_LIMITS.visionGlobal.limit}`,
            location: 'api/vision-extract',
          });
        }
      },
    },
  ))) return;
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

  if (!fitsImageByteBudget(images)) {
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
