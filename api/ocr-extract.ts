import { aiExtractPositions, isAiConfigured, AiInputTooLargeError, MAX_STATEMENT_CHARS } from './_lib/ai.js';
import { isSameOrigin, type ApiRequest, type ApiResponse } from './_lib/http.js';
import { insertError } from './_lib/analytics.js';
import { looksLikeStatement } from './_lib/looksLikeStatement.js';
import { enforceRateLimit, RATE_LIMITS } from './_lib/rateLimit.js';

/**
 * POST { statementText } -> AI extraction of statement positions, WITHOUT a paid
 * session. Free fallback for scanned PDFs whose positions the rule parser cannot
 * read from noisy OCR text (product decision: scans should work for free users).
 *
 * Guardrails: same-site origin + a hard input cap (bounds per-call cost to a
 * fraction of a cent) + a per-IP daily rate limit (RATE_LIMITS.ocr) that closes
 * (503) if the counter itself fails — this is the cost brake that keeps a script
 * from burning API credits on this free, unauthenticated path.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.ocr, 'deny'))) return;
  if (!isSameOrigin(req)) {
    res.status(403).json({ error: 'forbidden' });
    return;
  }

  const body = req.body as { statementText?: unknown } | undefined;
  const statementText = typeof body?.statementText === 'string' ? body.statementText : '';
  if (!statementText.trim() || statementText.length > MAX_STATEMENT_CHARS) {
    res.status(400).json({ error: 'invalid_statement_text' });
    return;
  }
  if (!isAiConfigured()) {
    res.status(503).json({ error: 'ai_unavailable' });
    return;
  }
  // Zero-token backstop: never spend model credits on something that isn't a
  // utility statement (the client already hides the AI button in that case).
  if (!looksLikeStatement(statementText).plausible) {
    res.status(422).json({ error: 'not_a_statement' });
    return;
  }

  try {
    const statement = await aiExtractPositions(statementText);
    res.status(200).json(statement);
  } catch (error: unknown) {
    if (error instanceof AiInputTooLargeError) {
      res.status(400).json({ error: 'invalid_statement_text' });
      return;
    }
    console.error('ocr-extract failed', error);
    await insertError({ kind: 'ocr_extract_failed', message: error instanceof Error ? error.message : String(error), location: 'api/ocr-extract' });
    res.status(500).json({ error: 'ai_failed' });
  }
}
