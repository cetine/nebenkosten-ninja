import type { PageImage } from '../pdf/renderPages';

const UNLOCK_KEY = 'nn_unlocked';

/**
 * Freischaltungen liegen in sessionStorage, nicht in localStorage.
 *
 * Das ist eine Produktentscheidung, keine technische: Bezahlt wird eine Auswertung, kein
 * dauerhafter Zugang. sessionStorage ueberlebt ein Neuladen und den Ruecksprung von Stripe
 * (gleicher Tab, gleicher Origin), endet aber mit dem Tab. Wer spaeter wiederkommt, sieht
 * die Paywall - auch fuer dieselbe Abrechnung.
 *
 * Bewusst nicht in-memory: Der Ruecksprung von Stripe ist selbst ein Seitenaufruf. Eine
 * Freischaltung, die nur im Arbeitsspeicher lebt, waere genau in dem Moment weg, in dem sie
 * entsteht, und jedes versehentliche Neuladen direkt nach dem Kauf haette 9,90 Euro
 * vernichtet - der kuerzeste Weg zu Erstattungsforderungen und Chargebacks.
 *
 * Die serverseitige Pruefung bleibt unveraendert: Eine Freischaltung gilt nur, wenn Stripe
 * eine bezahlte Session bestaetigt, die an genau diesen reportKey gebunden ist. sessionStorage
 * ist wie localStorage vom Nutzer manipulierbar und war nie die Sicherheitsgrenze.
 */
const store = (): Storage | null => {
  try {
    return globalThis.sessionStorage ?? null;
  } catch {
    return null; // z. B. blockierter Speicher: Freischaltung bleibt rein im Arbeitsspeicher
  }
};

/**
 * Loescht Freischaltungen aus der Zeit der geraetedauerhaften Speicherung.
 * Ohne das blieben sie unbegrenzt auf dem Geraet liegen, ohne je wieder gelesen zu werden -
 * totes Datum auf fremden Geraeten, und das passt nicht zu einem Produkt, dessen Versprechen
 * Datensparsamkeit ist. Einmal beim Start aufrufen.
 */
export function purgeLegacyDeviceUnlocks(): void {
  try {
    globalThis.localStorage?.removeItem(UNLOCK_KEY); // derselbe Name, anderer Speicher
  } catch {
    // Speicher nicht verfuegbar: nichts zu loeschen
  }
}

/** Raised when the server rejected the entered promo code (HTTP 400 invalid_promo). */
export class InvalidPromoError extends Error {
  constructor() {
    super('invalid_promo');
    this.name = 'InvalidPromoError';
  }
}

/** Raised when the server rate-limited the request (HTTP 429), so callers can
 *  show a specific "try again tomorrow / enter manually" message instead of a
 *  generic failure. */
export class RateLimitedError extends Error {
  constructor() {
    super('rate_limited');
    this.name = 'RateLimitedError';
  }
}

/** Raised when the shared daily emergency-brake bucket (RATE_LIMITS.visionGlobal — across every
 *  caller, not just this one) is exhausted (HTTP 429 with `error: 'capacity_exhausted'`).
 *  Deliberately distinct from RateLimitedError: that one is honest for "you personally already
 *  did this several times today", which would be a dishonest thing to tell someone hitting this
 *  case on their very first attempt of the day. */
export class CapacityExhaustedError extends Error {
  constructor() {
    super('capacity_exhausted');
    this.name = 'CapacityExhaustedError';
  }
}

/** Raised when the server rejected the request because the combined image payload exceeded
 *  its byte budget (HTTP 413) — should be rare, since the client already compresses page
 *  images to fit the same budget before sending, but a distinct error lets the caller show a
 *  specific message rather than a generic failure. */
export class ImagesTooLargeError extends Error {
  constructor() {
    super('images_too_large');
    this.name = 'ImagesTooLargeError';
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

/**
 * Outcome of verifying a Stripe checkout session against the server:
 *  - 'confirmed': the server has a paid Stripe session (bound to exactly the
 *    expected report fingerprint, when the caller checked one).
 *  - 'denied': the server was reachable and EXPLICITLY said the claim does not
 *    hold (not paid, or paid for a different report) — safe to forget.
 *  - 'unknown': the server could NOT be asked (network failure, non-2xx
 *    response, or an unparseable body). This is NOT a denial: callers must
 *    leave any local claim untouched and offer a retry. Collapsing this into
 *    a plain boolean caused a single failed request (e.g. a 502, or the WLAN
 *    dropping mid-request) to read as "not paid" — see BEFUND 1 in
 *    .superpowers/sdd/2026-07-28-fristen-kalender/final-fix-report.md, and
 *    BEFUND 3(a) in
 *    .superpowers/sdd/2026-07-28-handyfoto-delta/golive-payment-report.md,
 *    which found the exact same bug in the post-Stripe-redirect check this
 *    module used to do via a since-removed `verifyPayment` (see
 *    `verifyStripeReturn` below, which replaced it).
 */
export type UnlockStatus = 'confirmed' | 'denied' | 'unknown';

type VerifyServerResult = { status: UnlockStatus; reportKey?: string };

/**
 * Low-level three-state `/api/verify` call shared by `confirmUnlock` (session
 * id resolved from a stored local claim) and `verifyStripeReturn` (session id
 * taken directly from the `session_id` query param on the post-checkout
 * redirect, where there is no local claim yet — this IS how one gets
 * created). Never throws; a network failure, non-2xx response, or
 * unparseable body all resolve to 'unknown', never 'denied'.
 */
async function verifyServerSession(sessionId: string): Promise<VerifyServerResult> {
  let res: Response;
  try {
    res = await fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    });
  } catch {
    return { status: 'unknown' }; // network failure: we simply don't know
  }
  if (!res.ok) return { status: 'unknown' }; // server unreachable/erroring: still don't know

  let data: { paid?: boolean; reportKey?: string };
  try {
    data = await res.json();
  } catch {
    return { status: 'unknown' }; // malformed response body: treat as unknown, not denial
  }

  return {
    status: data.paid === true ? 'confirmed' : 'denied',
    reportKey: typeof data.reportKey === 'string' ? data.reportKey : undefined,
  };
}

/**
 * Server-authoritative unlock check. A report is unlocked only if a Stripe
 * session exists that is BOTH paid AND bound to this exact report fingerprint.
 * This is what makes the unlock tamper-resistant: a fabricated sessionStorage
 * claim has no valid paid session, and a session paid for another bill carries
 * a different reportKey, so neither confirms here.
 */
export async function confirmUnlock(reportKey: string): Promise<UnlockStatus> {
  const sessionId = getSessionIdFor(reportKey);
  if (!sessionId) return 'denied'; // no local claim: nothing to confirm or lose

  const { status, reportKey: paidFor } = await verifyServerSession(sessionId);
  if (status !== 'confirmed') return status;
  return paidFor === reportKey ? 'confirmed' : 'denied';
}

/**
 * Re-verifies a local unlock claim and reconciles storage: forgets it ONLY on
 * an explicit 'denied' from the server, never on 'unknown'. This is the single
 * place that combines confirmUnlock + forgetUnlock so that invariant can't be
 * broken again at a call site (BEFUND 1).
 */
export async function reconcileUnlock(reportKey: string): Promise<UnlockStatus> {
  const status = await confirmUnlock(reportKey);
  if (status === 'denied') forgetUnlock(reportKey);
  return status;
}

export type VerifyStripeReturnResult = VerifyServerResult;

/**
 * Verifies the Stripe checkout session id handed back in the `session_id`
 * query param right after the redirect from Stripe. Same three-state contract
 * as `confirmUnlock` (built on the same primitive, `verifyServerSession`), but
 * the session id is passed in directly rather than looked up from a stored
 * local claim.
 *
 * BEFUND 3(a)/(b) in
 * .superpowers/sdd/2026-07-28-handyfoto-delta/golive-payment-report.md: the
 * caller MUST treat 'unknown' as "ask again", never as "not paid" — a single
 * inconclusive call here used to be the ONLY check ever made, with no retry
 * and (once the URL's `session_id` was stripped) no way to make a second one.
 */
export async function verifyStripeReturn(sessionId: string): Promise<VerifyStripeReturnResult> {
  return verifyServerSession(sessionId);
}

type UnlockRecord = { sessionId: string; at: string };
type UnlockMap = Record<string, UnlockRecord>;

/**
 * Reads the map of paid report fingerprints for THIS browser session. Each unlock is bound
 * to ONE report (see reportKey.ts) and lives only as long as the tab: a paid bill stays
 * unlocked while the visitor keeps working, a newly uploaded bill is locked until it too is
 * paid for, and nothing survives into a later visit.
 */
function readUnlockMap(): UnlockMap {
  try {
    const raw = store()?.getItem(UNLOCK_KEY);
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
    store()?.setItem(UNLOCK_KEY, JSON.stringify({ ...map, [reportKey]: { sessionId, at: new Date().toISOString() } }));
  } catch {
    // Speicher blockiert: Freischaltung bleibt nur im Arbeitsspeicher dieser Ansicht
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
    store()?.setItem(UNLOCK_KEY, JSON.stringify(next));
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
  if (res.status === 429) throw new RateLimitedError();
  if (!res.ok) throw new Error(`ocr_extract_failed_${res.status}`);
  return res.json() as Promise<AiExtractResult>;
}

export function runAiReport(request: AiReportRequest): Promise<AiReportResult> {
  return postAi<AiReportResult>('/api/ai-report', { ...request });
}

/**
 * Free AI extraction for a photographed statement (no paid session): sends the rendered JPEG
 * page(s) — from imageFileToPageImage for a single photo, or renderPdfPagesToImages for a
 * multi-page scan — to the vision endpoint. The caller MUST show a consent notice before
 * calling this, same as runOcrExtract's text path.
 */
export async function runVisionExtract(images: PageImage[]): Promise<AiExtractResult> {
  const res = await fetch('/api/vision-extract', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      images: images.map(image => ({
        mediaType: 'image/jpeg',
        base64: image.dataUrl.slice(image.dataUrl.indexOf(',') + 1),
      })),
    }),
  });
  if (res.status === 429) {
    // Distinguish the shared global emergency brake from the regular per-IP limit — they need
    // different, honest messages (see CapacityExhaustedError's doc comment). try/catch, not
    // .catch() chaining: a malformed/absent body must fall through to the per-IP default
    // without throwing, and .json() itself (not just the promise it returns) is what can fail.
    let data: { error?: string } = {};
    try {
      data = await res.json();
    } catch {
      // no/invalid body — fall through to the per-IP default below
    }
    if (data.error === 'capacity_exhausted') throw new CapacityExhaustedError();
    throw new RateLimitedError();
  }
  if (res.status === 413) throw new ImagesTooLargeError();
  if (!res.ok) throw new Error(`vision_extract_failed_${res.status}`);
  return res.json() as Promise<AiExtractResult>;
}
