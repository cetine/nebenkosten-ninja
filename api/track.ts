import { insertEvent, insertError, isAnalyticsConfigured, ALLOWED_EVENTS } from './_lib/analytics.js';
import { isSameOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';

/**
 * Client -> server bridge for anonymous analytics + error telemetry.
 *
 * POST { kind: 'event', event, visitId?, meta? }
 *      { kind: 'error', errorKind, message?, location?, visitId?, meta? }
 * GET  -> { configured } probe (mirrors /api/ai-extract's availability flag), used
 *         to confirm the env wiring after a deploy without writing any data.
 *
 * Guardrails match the other unauthenticated endpoints: same-site origin only.
 * Telemetry must never surface as a user-visible failure, so a missing config or
 * an unrecognised payload returns 200 { stored: false } rather than an error
 * status; only a foreign origin (403) or a wrong method (405) is rejected.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method === 'GET') {
    res.status(200).json({ configured: isAnalyticsConfigured() });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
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
