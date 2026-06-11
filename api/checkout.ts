import { createCheckout } from './_lib/core.js';
import { requestOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const result = await createCheckout(requestOrigin(req));
    res.status(200).json(result);
  } catch (error: unknown) {
    console.error('checkout failed', error);
    res.status(500).json({ error: 'Checkout konnte nicht erstellt werden.' });
  }
}
