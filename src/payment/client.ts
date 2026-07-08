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
    // storage unavailable (private mode) — unlock stays session-only in memory
  }
}
