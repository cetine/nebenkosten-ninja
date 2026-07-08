import { createCheckout, InvalidPromoError } from './_lib/core.js';
import { requestOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const promoCode = typeof (req.body as { promoCode?: unknown } | undefined)?.promoCode === 'string'
    ? (req.body as { promoCode: string }).promoCode
    : undefined;

  try {
    const result = await createCheckout(requestOrigin(req), promoCode);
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
