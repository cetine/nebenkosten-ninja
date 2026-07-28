import {
  aiExtractPositionsFromImages, isVisionConfigured, AiUnavailableError, fitsImageByteBudget, type ToolCallImage,
} from './_lib/ai.js';
import { isSameOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { insertError } from './_lib/analytics.js';
import {
  enforceRateLimit, firstInWindow, RATE_LIMITS, GLOBAL_RATE_LIMIT_IDENTIFIER, type RateLimitRule,
} from './_lib/rateLimit.js';

/** Mirrors MAX_IMAGE_PAGES in src/pdf/renderPages.ts. Duplicated rather than imported: that
 *  module is browser-only (pdfjs-dist plus canvas/DOM APIs used inside its functions), while
 *  this is a Vercel serverless function — the same reasoning that keeps MAX_IMAGE_BASE64_BYTES
 *  duplicated in ai.ts instead of imported from the client. Keep in sync if either changes. */
const MAX_IMAGE_PAGES = 6;

/** Review Runde 1 (Controller-Entscheidung): the per-IP limit (RATE_LIMITS.vision) only caps
 *  cost per IP identity — an attacker with rotating IPs can re-earn it indefinitely (see the
 *  cost math in task-4-report.md). This is a second, IP-independent emergency brake shared by
 *  every caller. Sized as a worst-case backstop (~250 calls/day, low double-digit euros even at
 *  full six-page calls), not expected normal traffic — a niche tool sees nowhere near this. */
export const VISION_GLOBAL_WARNING_THRESHOLD = Math.ceil(RATE_LIMITS.visionGlobal.limit * 2 / 3);

/** Review Runde 2, Befund 2: NOT a real rate limit — reuses the same atomic bump_rate_limit
 *  counter purely as a one-shot "have we already warned this window" flag, via firstInWindow().
 *  Explicit, DB-backed state was chosen over an in-process module flag (which would fire once
 *  per Vercel instance, not once per day) and over relying on the main counter ever landing on
 *  an exact threshold value (fragile if the bump semantics ever change to something other than a
 *  strict +1 per call). windowSeconds matches RATE_LIMITS.visionGlobal so both reset in sync. */
const VISION_GLOBAL_WARNED_RULE: RateLimitRule = {
  bucket: 'vision_global_warned',
  limit: 1,
  windowSeconds: RATE_LIMITS.visionGlobal.windowSeconds,
};

type RawImage = { mediaType?: unknown; base64?: unknown };

/** Base64 encoding of the JPEG SOI marker (bytes 0xFF 0xD8 0xFF) — every real JPEG, and
 *  therefore every image src/pdf/renderPages.ts's canvas.toDataURL('image/jpeg', …) ever
 *  produces, starts with this fixed four-character prefix. Cheap to check and catches garbage
 *  before it reaches the model call (Review Runde 1, Befund 2). */
function looksLikeJpeg(base64: string): boolean {
  return base64.startsWith('/9j/');
}

/** Abschluss-Review, Befund I1: the magic-byte check above only verifies a FOUR-character
 *  prefix, so an 8-byte payload like "/9j/AAAA" passes it while costing an attacker nothing.
 *  That payload would still clear every other structural check (right mediaType, non-empty,
 *  under MAX_IMAGE_BASE64_BYTES) and reach the model call, bumping RATE_LIMITS.visionGlobal on
 *  the way — around 250 such requests over ~50 rotating IPs exhausts the shared daily budget and
 *  locks the photo feature for everyone, at near-zero cost to the attacker (the same
 *  availability attack the global brake exists to prevent, just moved one step earlier). A real
 *  phone photo of a statement page, even heavily compressed, is comfortably above this floor —
 *  it is a minimum-plausibility check, not a quality one. */
export const MIN_IMAGE_BASE64_BYTES = 5_000;

function isValidImage(image: RawImage): image is ToolCallImage {
  return (
    image.mediaType === 'image/jpeg'
    && typeof image.base64 === 'string'
    && image.base64.length >= MIN_IMAGE_BASE64_BYTES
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
 * limits are therefore the cost brake on this endpoint, but they serve DIFFERENT purposes and
 * sit at DIFFERENT points in the guard chain:
 *  - RATE_LIMITS.vision (per IP) is a flood guard, not a cost guard — it runs first, before any
 *    validation work, exactly like every other AI endpoint's rate limit.
 *  - RATE_LIMITS.visionGlobal (shared across every caller, regardless of IP — an emergency brake
 *    against a rotating-IP attacker re-earning the per-IP budget indefinitely) is a COST guard,
 *    so it runs LAST, immediately before the model call, after every structural check (origin,
 *    image format/magic-bytes, byte budget, vision-configuration) has already passed. Review
 *    Runde 2, Befund 1: placing it earlier let free, structurally-invalid junk (bad origin, bad
 *    base64, oversized payloads) exhaust the shared budget at zero cost to an attacker — a
 *    cheaper availability attack than the cost attack the brake exists to prevent. There must be
 *    no path from the last structural check to the model call that skips this bump.
 * See task-4-report.md for the cost math behind both numbers.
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

  if (!fitsImageByteBudget(images)) {
    res.status(413).json({ error: 'images_too_large' });
    return;
  }

  if (!isVisionConfigured()) {
    res.status(503).json({ error: 'ai_unavailable' });
    return;
  }

  // Cost brake (see the module doc comment above): every structural check has passed, so from
  // here on a request that proceeds is actually about to cost money. Nothing sits between this
  // guard and the model call below except the guard itself.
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
      // trades a cost risk for an availability risk. Fires exactly once per window (Review
      // Runde 2, Befund 2): firstInWindow() gates on the SAME atomic DB counter mechanism, so
      // only the first of the many requests that land in the warning range actually reports —
      // every other one (potentially dozens, across any number of concurrent Vercel instances)
      // sees `false` and stays silent.
      onCount: async count => {
        if (count < VISION_GLOBAL_WARNING_THRESHOLD || count > RATE_LIMITS.visionGlobal.limit) return;
        if (!(await firstInWindow(VISION_GLOBAL_WARNED_RULE, GLOBAL_RATE_LIMIT_IDENTIFIER))) return;
        await insertError({
          kind: 'vision_quota_warning',
          message: `${count}/${RATE_LIMITS.visionGlobal.limit}`,
          location: 'api/vision-extract',
        });
      },
    },
  ))) return;

  try {
    const statement = await aiExtractPositionsFromImages(images);
    res.status(200).json(statement);
  } catch (error: unknown) {
    // The OpenAI-compatible transport throws this when images are set but no vision-capable
    // model was explicitly configured (see ai.ts) — isVisionConfigured() above already catches
    // this case, so this branch is defense-in-depth against a TOCTOU env change, not the
    // primary guard.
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
