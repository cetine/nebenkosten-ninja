const UNLOCK_KEY = 'nn_unlocked';

/** Raised when the server rejected the entered promo code (HTTP 400 invalid_promo). */
export class InvalidPromoError extends Error {
  constructor() {
    super('invalid_promo');
    this.name = 'InvalidPromoError';
  }
}

export async function startCheckout(promoCode?: string): Promise<string> {
  const res = await fetch('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(promoCode ? { promoCode } : {}),
  });
  if (res.status === 400) {
    const data: { error?: string } = await res.json().catch(() => ({}));
    if (data.error === 'invalid_promo') throw new InvalidPromoError();
  }
  if (!res.ok) {
    throw new Error(`Checkout fehlgeschlagen (${res.status})`);
  }
  const data: { url?: string } = await res.json();
  if (!data.url) {
    throw new Error('Checkout-URL fehlt');
  }
  return data.url;
}

export async function verifyPayment(sessionId: string): Promise<boolean> {
  const res = await fetch('/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  });
  if (!res.ok) return false;
  const data: { paid?: boolean } = await res.json();
  return data.paid === true;
}

export function isUnlocked(): boolean {
  try {
    return localStorage.getItem(UNLOCK_KEY) !== null;
  } catch {
    return false;
  }
}

export function setUnlocked(sessionId: string): void {
  try {
    localStorage.setItem(UNLOCK_KEY, JSON.stringify({ sessionId, at: new Date().toISOString() }));
  } catch {
    // storage unavailable (private mode), unlock stays session-only in memory
  }
}

/** Session id of the paid unlock, authenticates the optional AI calls. */
export function getUnlockedSessionId(): string | null {
  try {
    const raw = localStorage.getItem(UNLOCK_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    const sessionId = (parsed as { sessionId?: unknown })?.sessionId;
    return typeof sessionId === 'string' ? sessionId : null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Optional AI layer (paid tier), see docs/ai-workflow.md
// ---------------------------------------------------------------------------

export type AiExtractResult = {
  positions: Array<{ category: string; customLabel?: string; amount: number }>;
  sizeSqm?: number;
  periodStart?: string;
  periodEnd?: string;
  nachzahlungEur?: number;
  receivedDate?: string;
};

export type AiReportResult = {
  summary: string;
  explanations: Array<{ ruleId: string; text: string }>;
  letterText: string;
};

export type AiReportRequest = {
  findings: Array<{
    ruleId: string;
    category: string;
    status: string;
    message: string;
    details?: string;
    legalRef?: string;
    savingPotentialEur?: number;
  }>;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  apartmentSizeSqm: number;
  nachzahlungEur?: number;
};

/** Feature flag: true only when the server has an AI key configured. */
export async function checkAiAvailable(): Promise<boolean> {
  try {
    const res = await fetch('/api/ai-extract');
    if (!res.ok) return false;
    const data: { available?: boolean } = await res.json();
    return data.available === true;
  } catch {
    return false;
  }
}

async function postAi<T>(path: string, payload: Record<string, unknown>): Promise<T> {
  const sessionId = getUnlockedSessionId();
  if (!sessionId) throw new Error('not_unlocked');
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...payload, sessionId }),
  });
  if (!res.ok) throw new Error(`ai_failed_${res.status}`);
  return res.json() as Promise<T>;
}

export function runAiExtract(statementText: string): Promise<AiExtractResult> {
  return postAi<AiExtractResult>('/api/ai-extract', { statementText });
}

/**
 * Free AI extraction for scanned PDFs (no paid session): sends the OCR text to
 * the AI provider. The caller MUST show a consent notice before calling this.
 */
export async function runOcrExtract(statementText: string): Promise<AiExtractResult> {
  const res = await fetch('/api/ocr-extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ statementText }),
  });
  if (!res.ok) throw new Error(`ocr_extract_failed_${res.status}`);
  return res.json() as Promise<AiExtractResult>;
}

export function runAiReport(request: AiReportRequest): Promise<AiReportResult> {
  return postAi<AiReportResult>('/api/ai-report', { ...request });
}
