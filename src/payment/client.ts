const UNLOCK_KEY = 'nn_unlocked';

/** Raised when the server rejected the entered promo code (HTTP 400 invalid_promo). */
export class InvalidPromoError extends Error {
  constructor() {
    super('invalid_promo');
    this.name = 'InvalidPromoError';
  }
}

export async function startCheckout(reportKey: string, promoCode?: string): Promise<string> {
  const res = await fetch('/api/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    // reportKey binds this payment to the specific bill (server stores it in the
    // Stripe session metadata) so it can't later unlock a different report.
    body: JSON.stringify({ reportKey, ...(promoCode ? { promoCode } : {}) }),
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

export type VerifyResult = { paid: boolean; reportKey?: string };

/** Verifies a session with Stripe (server-side) and returns the report it paid for. */
export async function verifyPayment(sessionId: string): Promise<VerifyResult> {
  const res = await fetch('/api/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  });
  if (!res.ok) return { paid: false };
  const data: { paid?: boolean; reportKey?: string } = await res.json();
  return {
    paid: data.paid === true,
    reportKey: typeof data.reportKey === 'string' ? data.reportKey : undefined,
  };
}

/**
 * Server-authoritative unlock check. A report is unlocked only if a Stripe
 * session exists that is BOTH paid AND bound to this exact report fingerprint.
 * This is what makes the per-document unlock tamper-resistant: a fabricated
 * localStorage claim has no valid paid session, and a session paid for another
 * bill carries a different reportKey, so neither confirms here.
 */
export async function confirmUnlock(reportKey: string): Promise<boolean> {
  const sessionId = getSessionIdFor(reportKey);
  if (!sessionId) return false;
  try {
    const { paid, reportKey: paidFor } = await verifyPayment(sessionId);
    return paid && paidFor === reportKey;
  } catch {
    return false;
  }
}

type UnlockRecord = { sessionId: string; at: string };
type UnlockMap = Record<string, UnlockRecord>;

/**
 * Reads the map of paid report fingerprints. Each unlock is bound to ONE report
 * (see reportKey.ts), so a paid bill stays unlocked while a newly uploaded bill
 * is locked until it too is paid for. Legacy single-flag values (from before
 * per-report unlocks) don't match any report key and are simply ignored.
 */
function readUnlockMap(): UnlockMap {
  try {
    const raw = localStorage.getItem(UNLOCK_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    return parsed as UnlockMap;
  } catch {
    return {};
  }
}

/** True only if THIS specific report (by fingerprint) has been paid for. */
export function isUnlocked(reportKey: string): boolean {
  const rec = readUnlockMap()[reportKey];
  return !!rec && typeof rec.sessionId === 'string';
}

/** Persists a paid unlock for one specific report fingerprint. */
export function rememberUnlock(reportKey: string, sessionId: string): void {
  try {
    const map = readUnlockMap();
    localStorage.setItem(UNLOCK_KEY, JSON.stringify({ ...map, [reportKey]: { sessionId, at: new Date().toISOString() } }));
  } catch {
    // storage unavailable (private mode): unlock stays session-only in memory
  }
}

/** The paid session id stored for one report fingerprint, if any. */
export function getSessionIdFor(reportKey: string): string | null {
  const rec = readUnlockMap()[reportKey];
  return rec && typeof rec.sessionId === 'string' ? rec.sessionId : null;
}

/** Drops a stored unlock claim (e.g. when the server declines to confirm it). */
export function forgetUnlock(reportKey: string): void {
  try {
    const map = readUnlockMap();
    if (!(reportKey in map)) return;
    const next = Object.fromEntries(Object.entries(map).filter(([k]) => k !== reportKey));
    localStorage.setItem(UNLOCK_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

/**
 * A paid session id, used to authenticate the optional server-side AI calls
 * (the server re-verifies it with Stripe). The AI layer is only offered for an
 * already-unlocked report, and any paid session satisfies the server check, so
 * the most recent one is returned.
 */
export function getUnlockedSessionId(): string | null {
  const records = Object.values(readUnlockMap())
    .filter((r): r is UnlockRecord => !!r && typeof r.sessionId === 'string' && typeof r.at === 'string')
    .sort((a, b) => (a.at < b.at ? 1 : -1));
  return records[0]?.sessionId ?? null;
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
