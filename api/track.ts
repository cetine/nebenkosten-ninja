import { insertEvent, insertError, isAnalyticsConfigured, ALLOWED_EVENTS } from './_lib/analytics.js';
import { isSameOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { enforceRateLimit, isRateLimitConfigured, RATE_LIMITS } from './_lib/rateLimit.js';

/**
 * Client -> server bridge for anonymous analytics + error telemetry.
 *
 * POST { kind: 'event', event, visitId?, meta? }
 *      { kind: 'error', errorKind, message?, location?, visitId?, meta? }
 * GET  -> { configured, rateLimitConfigured } probe (mirrors /api/ai-extract's
 *         availability flag), used to confirm the env wiring after a deploy
 *         without writing any data. `rateLimitConfigured` is the deploy-time
 *         check for the "Befund 1" observability gap: without it, a missing
 *         Supabase env var makes the cost brake in rateLimit.ts silently
 *         inert (no error, no 503) — checking this after every deploy is how
 *         you'd actually notice.
 *
 * Guardrails: same-site origin + a per-IP rate limit (RATE_LIMITS.track) that
 * fails OPEN (a broken counter must not take telemetry down with it — unlike
 * the paid/AI endpoints, this path never costs money). Telemetry must never
 * surface as a user-visible failure, so a missing config or an unrecognised
 * payload returns 200 { stored: false } rather than an error status; only a
 * foreign origin (403), a wrong method (405), or exceeding the rate limit
 * (429) is rejected.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method === 'GET') {
    res.status(200).json({ configured: isAnalyticsConfigured(), rateLimitConfigured: isRateLimitConfigured() });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  // 'allow': telemetry must never block the user experience, even if the
  // rate-limit counter itself is unavailable (see rateLimit.ts).
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.track, 'allow'))) return;
  if (!isSameOrigin(req)) {
    res.status(403).json({ error: 'forbidden' });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const kind = typeof body?.kind === 'string' ? body.kind : '';

  if (kind === 'event') {
    const event = typeof body?.event === 'string' ? body.event : '';
    if (!ALLOWED_EVENTS.has(event)) {
      res.status(200).json({ ok: true, stored: false });
      return;
    }
    const stored = await insertEvent({ event, visitId: body?.visitId, meta: body?.meta });
    res.status(200).json({ ok: true, stored });
    return;
  }

  if (kind === 'error') {
    const errorKind = typeof body?.errorKind === 'string' ? body.errorKind : '';
    if (!errorKind) {
      res.status(200).json({ ok: true, stored: false });
      return;
    }
    const stored = await insertError({
      kind: errorKind,
      message: body?.message,
      location: body?.location,
      visitId: body?.visitId,
      meta: body?.meta,
    });
    res.status(200).json({ ok: true, stored });
    return;
  }

  res.status(200).json({ ok: true, stored: false });
}
