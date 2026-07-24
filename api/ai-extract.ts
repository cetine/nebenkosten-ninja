import { verifySession } from './_lib/core.js';
import { aiExtractPositions, isAiConfigured, AiInputTooLargeError, MAX_STATEMENT_CHARS } from './_lib/ai.js';
import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { insertError } from './_lib/analytics.js';

/**
 * POST { sessionId, statementText } → AI re-extraction of statement positions.
 * Paid-gated: the Stripe session is re-verified server-side on every call, so
 * AI cost only ever accrues for paying customers.
 * GET → { available } feature flag for the client.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method === 'GET') {
    res.status(200).json({ available: isAiConfigured() });
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = req.body as { sessionId?: unknown; statementText?: unknown } | undefined;
  const sessionId = typeof body?.sessionId === 'string' ? body.sessionId : '';
  const statementText = typeof body?.statementText === 'string' ? body.statementText : '';

  if (!sessionId || sessionId.length > 200) {
    res.status(400).json({ error: 'invalid_session' });
    return;
  }
  if (!statementText.trim() || statementText.length > MAX_STATEMENT_CHARS) {
    res.status(400).json({ error: 'invalid_statement_text' });
    return;
  }
  if (!isAiConfigured()) {
    res.status(503).json({ error: 'ai_unavailable' });
    return;
  }

  try {
    const { paid } = await verifySession(sessionId);
    if (!paid) {
      res.status(402).json({ error: 'payment_required' });
      return;
    }
    const statement = await aiExtractPositions(statementText);
    res.status(200).json(statement);
  } catch (error: unknown) {
    if (error instanceof AiInputTooLargeError) {
      res.status(400).json({ error: 'invalid_statement_text' });
      return;
    }
    console.error('ai-extract failed', error);
    await insertError({ kind: 'ai_extract_failed', message: error instanceof Error ? error.message : String(error), location: 'api/ai-extract' });
    res.status(500).json({ error: 'ai_failed' });
  }
}
