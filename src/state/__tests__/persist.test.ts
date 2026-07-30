import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  savePendingVerifySessionId, loadPendingVerifySessionId, clearPendingVerifySessionId,
} from '../persist';

function makeSessionStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
}

beforeEach(() => {
  vi.stubGlobal('sessionStorage', makeSessionStorage());
});

/**
 * BEFUND 3(a) in .superpowers/sdd/2026-07-28-handyfoto-delta/golive-payment-report.md:
 * the Stripe session id from the post-redirect `session_id` query param must survive
 * an inconclusive /api/verify call (and a reload) so a retry has something to retry
 * with — this is the storage half of that fix.
 */
describe('pending verify session id (BEFUND 3a)', () => {
  it('returns null when nothing is pending', () => {
    expect(loadPendingVerifySessionId()).toBeNull();
  });

  it('round-trips a saved session id', () => {
    savePendingVerifySessionId('cs_test_123');
    expect(loadPendingVerifySessionId()).toBe('cs_test_123');
  });

  it('clears the pending session id once verification is definitive', () => {
    savePendingVerifySessionId('cs_test_123');
    clearPendingVerifySessionId();
    expect(loadPendingVerifySessionId()).toBeNull();
  });

  it('save survives storage being unavailable (private browsing) without throwing', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => { throw new Error('SecurityError'); },
      setItem: () => { throw new Error('SecurityError'); },
      removeItem: () => { throw new Error('SecurityError'); },
    });
    expect(() => savePendingVerifySessionId('cs_test_123')).not.toThrow();
    expect(loadPendingVerifySessionId()).toBeNull();
    expect(() => clearPendingVerifySessionId()).not.toThrow();
  });
});
