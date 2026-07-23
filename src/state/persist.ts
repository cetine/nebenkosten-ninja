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
