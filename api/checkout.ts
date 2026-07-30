import { createCheckout, InvalidPromoError } from './_lib/core.js';
import { requestOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { insertError } from './_lib/analytics.js';
import { enforceRateLimit, RATE_LIMITS } from './_lib/rateLimit.js';

/**
 * Rate-limited per IP (RATE_LIMITS.checkout) — see that constant's comment in
 * rateLimit.ts for the current limit and why `onStoreFailure: 'allow'` (not
 * 'deny') is correct here: a Supabase outage must never also take down the
 * revenue path (BEFUND 2 in
 * .superpowers/sdd/2026-07-28-handyfoto-delta/golive-payment-report.md).
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.checkout, 'allow'))) return;

  const body = req.body as { promoCode?: unknown; reportKey?: unknown } | undefined;
  const promoCode = typeof body?.promoCode === 'string' ? body.promoCode : undefined;
  const reportKey = typeof body?.reportKey === 'string' ? body.reportKey : undefined;

  try {
    const result = await createCheckout(requestOrigin(req), promoCode, reportKey);
    res.status(200).json(result);
  } catch (error: unknown) {
    if (error instanceof InvalidPromoError) {
      res.status(400).json({ error: 'invalid_promo' });
      return;
    }
    console.error('checkout failed', error);
    // BEFUND 1: without this, a total outage of Stripe session creation left
    // zero trace anywhere someone would actually look (Vercel logs expire
    // after an hour) — `kind` is distinct from verify's so the two failure
    // points ("can't even start a purchase" vs. "can't confirm one") are
    // tellable apart in `errors`.
    await insertError({ kind: 'checkout_failed', message: error instanceof Error ? error.message : String(error), location: 'api/checkout' });
    res.status(500).json({ error: 'Checkout konnte nicht erstellt werden.' });
  }
}
