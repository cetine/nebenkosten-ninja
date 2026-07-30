const PENDING_KEY = 'nn_pending_check';

/** Snapshot of the form, saved before the Stripe redirect and restored after. */
export type FormSnapshot = {
  sizeSqm: string;
  persons: string;
  billingStart: string;
  billingEnd: string;
  receivedDate: string;
  nachzahlung: string;
  heatingShare?: string;
  co2Split?: 'yes' | 'no' | 'unknown' | '';
  positions: Array<{
    id: string;
    category: string;
    customLabel: string;
    amount: string;
    enabled: boolean;
  }>;
  /** Raw PDF text (capped), survives the Stripe redirect for the AI re-extraction */
  statementText?: string;
};

export function savePendingCheck(snapshot: FormSnapshot): void {
  try {
    sessionStorage.setItem(PENDING_KEY, JSON.stringify(snapshot));
  } catch {
    // storage unavailable, user will have to re-enter after redirect
  }
}

export function loadPendingCheck(): FormSnapshot | null {
  try {
    const raw = sessionStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as FormSnapshot).positions)) {
      return null;
    }
    return parsed as FormSnapshot;
  } catch {
    return null;
  }
}

export function clearPendingCheck(): void {
  try {
    sessionStorage.removeItem(PENDING_KEY);
  } catch {
    // ignore
  }
}

const PENDING_VERIFY_SESSION_KEY = 'nn_pending_verify_session_id';

/**
 * Persists the Stripe checkout session id from the post-redirect `session_id`
 * query param until it has been definitively verified (paid or not) — BEFUND
 * 3(a) in .superpowers/sdd/2026-07-28-handyfoto-delta/golive-payment-report.md.
 * The app strips `session_id` from the URL immediately for a clean address
 * bar, so without this the identifier would be gone the moment a single
 * verify call turns out inconclusive (network error, 5xx, ...), leaving
 * nothing for a retry to use — and, on a reload, nothing to resume from
 * either.
 */
export function savePendingVerifySessionId(sessionId: string): void {
  try {
    sessionStorage.setItem(PENDING_VERIFY_SESSION_KEY, sessionId);
  } catch {
    // storage unavailable: a same-page retry still works via in-memory state,
    // just not one that survives a reload
  }
}

export function loadPendingVerifySessionId(): string | null {
  try {
    return sessionStorage.getItem(PENDING_VERIFY_SESSION_KEY);
  } catch {
    return null;
  }
}

/** Called once a verification comes back definitive (confirmed or denied) —
 *  nothing left to retry. */
export function clearPendingVerifySessionId(): void {
  try {
    sessionStorage.removeItem(PENDING_VERIFY_SESSION_KEY);
  } catch {
    // ignore
  }
}
