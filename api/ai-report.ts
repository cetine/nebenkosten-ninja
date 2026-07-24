import { verifySession } from './_lib/core.js';
import { aiComposeReport, isAiConfigured } from './_lib/ai.js';
import type { AiFinding } from './_lib/ai.js';
import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { insertError } from './_lib/analytics.js';

/**
 * POST { sessionId, findings, billingPeriodStart, billingPeriodEnd,
 *        apartmentSizeSqm, nachzahlungEur? }
 * → plain-language explanations + tailored objection letter.
 * Paid-gated like ai-extract; findings come from the client-side rule engine
 * and are length-capped — the model only reformulates, never judges.
 */
export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const body = req.body as Record<string, unknown> | undefined;
  const sessionId = typeof body?.sessionId === 'string' ? body.sessionId : '';
  const findings = Array.isArray(body?.findings) ? body.findings as AiFinding[] : [];

  if (!sessionId || sessionId.length > 200) {
    res.status(400).json({ error: 'invalid_session' });
    return;
  }
  const validFindings = findings.filter(f =>
    typeof f === 'object' && f !== null
    && typeof (f as AiFinding).ruleId === 'string'
    && typeof (f as AiFinding).message === 'string'
  );
  if (validFindings.length === 0 || validFindings.length > 20) {
    res.status(400).json({ error: 'invalid_findings' });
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
    const report = await aiComposeReport({
      findings: validFindings,
      billingPeriodStart: String(body?.billingPeriodStart ?? '').slice(0, 20),
      billingPeriodEnd: String(body?.billingPeriodEnd ?? '').slice(0, 20),
      apartmentSizeSqm: Number(body?.apartmentSizeSqm) || 0,
      nachzahlungEur: typeof body?.nachzahlungEur === 'number' ? body.nachzahlungEur : undefined,
    });
    res.status(200).json(report);
  } catch (error: unknown) {
    console.error('ai-report failed', error);
    await insertError({ kind: 'ai_report_failed', message: error instanceof Error ? error.message : String(error), location: 'api/ai-report' });
    res.status(500).json({ error: 'ai_failed' });
  }
}
