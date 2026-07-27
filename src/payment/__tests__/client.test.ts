import { describe, it, expect, beforeEach, vi } from 'vitest';
import { isUnlocked, rememberUnlock, getUnlockedSessionId, getSessionIdFor, forgetUnlock, confirmUnlock } from '../client';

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

  describe('getSessionIdFor / forgetUnlock', () => {
    it('returns the session bound to a specific report, null otherwise', () => {
      rememberUnlock('reportA', 'cs_a');
      expect(getSessionIdFor('reportA')).toBe('cs_a');
      expect(getSessionIdFor('reportB')).toBeNull();
    });

    it('forgetUnlock drops only the named claim', () => {
      rememberUnlock('reportA', 'cs_a');
      rememberUnlock('reportB', 'cs_b');
      forgetUnlock('reportA');
      expect(isUnlocked('reportA')).toBe(false);
      expect(isUnlocked('reportB')).toBe(true);
    });
  });

  describe('confirmUnlock (server-authoritative)', () => {
    function stubVerify(response: { paid: boolean; reportKey?: string } | null) {
      vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: response !== null,
        json: async () => response ?? {},
      })));
    }

    it('is false with no local claim (and makes no request)', async () => {
      const fetchSpy = vi.fn();
      vi.stubGlobal('fetch', fetchSpy);
      expect(await confirmUnlock('reportA')).toBe(false);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('confirms when the server reports paid AND the bound report matches', async () => {
      rememberUnlock('reportA', 'cs_a');
      stubVerify({ paid: true, reportKey: 'reportA' });
      expect(await confirmUnlock('reportA')).toBe(true);
    });

    it('rejects a payment bound to a different bill (reuse blocked)', async () => {
      // localStorage claims reportB is paid, but the session actually paid reportA.
      localStorage.setItem(KEY, JSON.stringify({ reportB: { sessionId: 'cs_a', at: '2026-06-01T00:00:00.000Z' } }));
      stubVerify({ paid: true, reportKey: 'reportA' });
      expect(await confirmUnlock('reportB')).toBe(false);
    });

    it('rejects when the server says not paid (fabricated claim)', async () => {
      localStorage.setItem(KEY, JSON.stringify({ reportA: { sessionId: 'forged', at: '2026-06-01T00:00:00.000Z' } }));
      stubVerify({ paid: false });
      expect(await confirmUnlock('reportA')).toBe(false);
    });

    it('rejects on a network/server error', async () => {
      rememberUnlock('reportA', 'cs_a');
      stubVerify(null); // res.ok === false
      expect(await confirmUnlock('reportA')).toBe(false);
    });
  });
});
