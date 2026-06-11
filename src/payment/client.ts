const UNLOCK_KEY = 'nn_unlocked';

export async function startCheckout(): Promise<string> {
  const res = await fetch('/api/checkout', { method: 'POST' });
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
