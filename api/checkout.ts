import { createCheckout, InvalidPromoError } from './_lib/core.js';
import { requestOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { enforceRateLimit, RATE_LIMITS } from './_lib/rateLimit.js';

/**
 * Rate-limited per IP (RATE_LIMITS.checkout): without this, an arbitrary promo
 * code could be brute-forced via stripe.promotionCodes.list (see createCheckout
 * in _lib/core.js), one guess per request.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.checkout, 'deny'))) return;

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
    res.status(500).json({ error: 'Checkout konnte nicht erstellt werden.' });
  }
}
