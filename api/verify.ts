import { verifySession } from './_lib/core.js';
import type { ApiRequest, ApiResponse } from './_lib/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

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
    res.status(500).json({ error: 'Zahlung konnte nicht geprüft werden.' });
  }
}
