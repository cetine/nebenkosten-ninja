import { describe, it, expect, beforeEach, vi } from 'vitest';
import { isUnlocked, rememberUnlock, getUnlockedSessionId } from '../client';

function makeLocalStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
}

const KEY = 'nn_unlocked';

beforeEach(() => {
  vi.stubGlobal('localStorage', makeLocalStorage());
});

describe('per-document unlock store', () => {
  it('reports a report as locked until it is remembered', () => {
    expect(isUnlocked('reportA')).toBe(false);
    rememberUnlock('reportA', 'cs_test_1');
    expect(isUnlocked('reportA')).toBe(true);
  });

  it('only unlocks the paid report, not a different one', () => {
    rememberUnlock('reportA', 'cs_test_1');
    expect(isUnlocked('reportA')).toBe(true);
    expect(isUnlocked('reportB')).toBe(false); // a newly uploaded, unpaid bill
  });

  it('accumulates multiple paid reports independently', () => {
    rememberUnlock('reportA', 'cs_a');
    rememberUnlock('reportB', 'cs_b');
    expect(isUnlocked('reportA')).toBe(true);
    expect(isUnlocked('reportB')).toBe(true);
    expect(isUnlocked('reportC')).toBe(false);
  });

  it('ignores a legacy global-flag value (pre per-report unlocks)', () => {
    // Old format was a single { sessionId, at } object with no report keys.
    localStorage.setItem(KEY, JSON.stringify({ sessionId: 'cs_old', at: '2026-01-01T00:00:00.000Z' }));
    expect(isUnlocked('reportA')).toBe(false);
  });

  it('survives corrupt storage without throwing', () => {
    localStorage.setItem(KEY, '{not json');
    expect(isUnlocked('reportA')).toBe(false);
    expect(getUnlockedSessionId()).toBeNull();
  });

  describe('getUnlockedSessionId (for the optional AI calls)', () => {
    it('returns null when nothing is unlocked', () => {
      expect(getUnlockedSessionId()).toBeNull();
    });

    it('returns the most recently paid session', () => {
      localStorage.setItem(KEY, JSON.stringify({
        reportA: { sessionId: 'cs_old', at: '2026-01-01T00:00:00.000Z' },
        reportB: { sessionId: 'cs_new', at: '2026-06-01T00:00:00.000Z' },
      }));
      expect(getUnlockedSessionId()).toBe('cs_new');
    });
  });
});
