import { verifySession } from './_lib/core.js';
import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { insertError } from './_lib/analytics.js';
import { enforceRateLimit, RATE_LIMITS } from './_lib/rateLimit.js';

/**
 * Rate-limited per IP (RATE_LIMITS.verify) — see that constant's comment in
 * rateLimit.ts for the current limit and why `onStoreFailure: 'allow'` (not
 * 'deny') is correct here: this is the endpoint that confirms a payment
 * someone already made, so a Supabase outage must not ALSO make it
 * unreachable (BEFUND 2 in
 * .superpowers/sdd/2026-07-28-handyfoto-delta/golive-payment-report.md).
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.verify, 'allow'))) return;

  const body = req.body as { sessionId?: unknown } | undefined;
  const sessionId = typeof body?.sessionId === 'string' ? body.sessionId : '';
  if (!sessionId || sessionId.length > 200) {
    res.status(400).json({ error: 'Ungültige Session.' });
    return;
  }

  try {
    const result = await verifySession(sessionId);
    res.status(200).json(result);
  } catch (error: unknown) {
    console.error('verify failed', error);
    // BEFUND 1: a Stripe outage (or any other unexpected verifySession
    // failure) previously left no trace at all — `verify_failed` is kept
    // distinct from checkout's `checkout_failed` so the two payment-path
    // failure points are tellable apart in `errors`.
    await insertError({ kind: 'verify_failed', message: error instanceof Error ? error.message : String(error), location: 'api/verify' });
    res.status(500).json({ error: 'Zahlung konnte nicht geprüft werden.' });
  }
}
