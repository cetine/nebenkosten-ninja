import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  isUnlocked, rememberUnlock, getUnlockedSessionId, getSessionIdFor, forgetUnlock, confirmUnlock,
  reconcileUnlock, migrateLegacyUnlock, verifyStripeReturn, runVisionExtract, RateLimitedError, ImagesTooLargeError,
  CapacityExhaustedError,
} from '../client';
import type { PageImage } from '../../pdf/renderPages';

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

  describe('confirmUnlock (server-authoritative, three-state — BEFUND 1)', () => {
    function stubVerify(response: { paid: boolean; reportKey?: string } | null) {
      vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: response !== null,
        json: async () => response ?? {},
      })));
    }

    it("is 'denied' with no local claim (and makes no request)", async () => {
      const fetchSpy = vi.fn();
      vi.stubGlobal('fetch', fetchSpy);
      expect(await confirmUnlock('reportA')).toBe('denied');
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("is 'confirmed' when the server reports paid AND the bound report matches", async () => {
      rememberUnlock('reportA', 'cs_a');
      stubVerify({ paid: true, reportKey: 'reportA' });
      expect(await confirmUnlock('reportA')).toBe('confirmed');
    });

    it("is 'denied' for a payment bound to a different bill (reuse blocked)", async () => {
      // localStorage claims reportB is paid, but the session actually paid reportA.
      localStorage.setItem(KEY, JSON.stringify({ reportB: { sessionId: 'cs_a', at: '2026-06-01T00:00:00.000Z' } }));
      stubVerify({ paid: true, reportKey: 'reportA' });
      expect(await confirmUnlock('reportB')).toBe('denied');
    });

    it("is 'denied' when the server explicitly says not paid (fabricated claim)", async () => {
      localStorage.setItem(KEY, JSON.stringify({ reportA: { sessionId: 'forged', at: '2026-06-01T00:00:00.000Z' } }));
      stubVerify({ paid: false });
      expect(await confirmUnlock('reportA')).toBe('denied');
    });

    it("is 'unknown' — NOT 'denied' — on a non-2xx server response (e.g. a 502)", async () => {
      rememberUnlock('reportA', 'cs_a');
      stubVerify(null); // res.ok === false
      expect(await confirmUnlock('reportA')).toBe('unknown');
    });

    it("is 'unknown' — NOT 'denied' — when fetch itself throws (offline/WLAN drop)", async () => {
      rememberUnlock('reportA', 'cs_a');
      vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
      expect(await confirmUnlock('reportA')).toBe('unknown');
    });

    it("is 'unknown' when the response body isn't valid JSON", async () => {
      rememberUnlock('reportA', 'cs_a');
      vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: true,
        json: async () => { throw new SyntaxError('Unexpected token'); },
      })));
      expect(await confirmUnlock('reportA')).toBe('unknown');
    });
  });

  describe('reconcileUnlock (BEFUND 1: a network error must not delete a paid unlock)', () => {
    function stubVerify(response: { paid: boolean; reportKey?: string } | null) {
      vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: response !== null,
        json: async () => response ?? {},
      })));
    }

    it('THE critical regression test: a network error leaves the local claim intact', async () => {
      rememberUnlock('reportA', 'cs_a');
      vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));

      const status = await reconcileUnlock('reportA');

      expect(status).toBe('unknown');
      // The whole point of BEFUND 1: forgetUnlock must NOT have run.
      expect(isUnlocked('reportA')).toBe(true);
      expect(getSessionIdFor('reportA')).toBe('cs_a');
    });

    it('a server error (non-2xx) also leaves the local claim intact', async () => {
      rememberUnlock('reportA', 'cs_a');
      stubVerify(null);
      await reconcileUnlock('reportA');
      expect(isUnlocked('reportA')).toBe(true);
    });

    it('an explicit denial DOES forget the claim', async () => {
      rememberUnlock('reportA', 'cs_a');
      stubVerify({ paid: false });
      const status = await reconcileUnlock('reportA');
      expect(status).toBe('denied');
      expect(isUnlocked('reportA')).toBe(false);
    });

    it('a confirmation keeps the claim (and does not touch storage)', async () => {
      rememberUnlock('reportA', 'cs_a');
      stubVerify({ paid: true, reportKey: 'reportA' });
      const status = await reconcileUnlock('reportA');
      expect(status).toBe('confirmed');
      expect(isUnlocked('reportA')).toBe(true);
    });
  });

  describe('migrateLegacyUnlock (BEFUND 2: fingerprint migration)', () => {
    function stubVerify(response: { paid: boolean; reportKey?: string } | null) {
      vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: response !== null,
        json: async () => response ?? {},
      })));
    }

    it('re-stores a confirmed legacy claim under the new key and drops the old one', async () => {
      rememberUnlock('legacyKey', 'cs_old');
      stubVerify({ paid: true, reportKey: 'legacyKey' }); // Stripe metadata still has the OLD key

      const status = await migrateLegacyUnlock('newKey', 'legacyKey');

      expect(status).toBe('confirmed');
      expect(isUnlocked('newKey')).toBe(true);
      expect(getSessionIdFor('newKey')).toBe('cs_old');
      expect(isUnlocked('legacyKey')).toBe(false); // migrated away
    });

    it('a network error during migration leaves the legacy claim untouched (and does not create the new one)', async () => {
      rememberUnlock('legacyKey', 'cs_old');
      vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));

      const status = await migrateLegacyUnlock('newKey', 'legacyKey');

      expect(status).toBe('unknown');
      expect(isUnlocked('legacyKey')).toBe(true);
      expect(isUnlocked('newKey')).toBe(false);
    });

    it('an explicit denial forgets the legacy claim without creating a new one', async () => {
      rememberUnlock('legacyKey', 'cs_old');
      stubVerify({ paid: false });

      const status = await migrateLegacyUnlock('newKey', 'legacyKey');

      expect(status).toBe('denied');
      expect(isUnlocked('legacyKey')).toBe(false);
      expect(isUnlocked('newKey')).toBe(false);
    });
  });

  describe('verifyStripeReturn (BEFUND 3a/3b: session id straight from the post-checkout redirect)', () => {
    function stubVerify(response: { paid: boolean; reportKey?: string } | null) {
      vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: response !== null,
        json: async () => response ?? {},
      })));
    }

    it("is 'confirmed' with the paid-for reportKey when the server says paid", async () => {
      stubVerify({ paid: true, reportKey: 'reportA' });
      expect(await verifyStripeReturn('cs_a')).toEqual({ status: 'confirmed', reportKey: 'reportA' });
    });

    it("is 'denied' when the server explicitly says not paid", async () => {
      stubVerify({ paid: false });
      expect(await verifyStripeReturn('cs_a')).toEqual({ status: 'denied', reportKey: undefined });
    });

    it("is 'unknown' — NOT 'denied' — on a non-2xx server response (e.g. a 502)", async () => {
      stubVerify(null);
      expect(await verifyStripeReturn('cs_a')).toEqual({ status: 'unknown' });
    });

    it("is 'unknown' — NOT 'denied' — when fetch itself throws (offline/WLAN drop)", async () => {
      vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
      expect(await verifyStripeReturn('cs_a')).toEqual({ status: 'unknown' });
    });

    it("is 'unknown' when the response body isn't valid JSON", async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({
        ok: true,
        json: async () => { throw new SyntaxError('Unexpected token'); },
      })));
      expect(await verifyStripeReturn('cs_a')).toEqual({ status: 'unknown' });
    });

    it('sends the session id as the request body', async () => {
      const fetchMock = vi.fn(async (_url: string, _init: { body: string }) => ({
        ok: true,
        json: async () => ({ paid: true, reportKey: 'reportA' }),
      }));
      vi.stubGlobal('fetch', fetchMock);
      await verifyStripeReturn('cs_direct_from_url');
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('/api/verify');
      expect(JSON.parse(init.body)).toEqual({ sessionId: 'cs_direct_from_url' });
    });
  });

  describe('runVisionExtract (free photo fallback, no paid session)', () => {
    const page = (dataUrl: string): PageImage => ({ dataUrl, base64Bytes: 4 });

    it('strips the data-URL prefix and sends the raw base64 with mediaType image/jpeg', async () => {
      const fetchMock = vi.fn(async (_url: string, _init: { body: string }) => ({
        ok: true,
        json: async () => ({ positions: [{ category: 'Grundsteuer', amount: 420 }] }),
      }));
      vi.stubGlobal('fetch', fetchMock);

      const result = await runVisionExtract([page('data:image/jpeg;base64,AAAA')]);
      expect(result.positions).toEqual([{ category: 'Grundsteuer', amount: 420 }]);

      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('/api/vision-extract');
      expect(JSON.parse(init.body)).toEqual({ images: [{ mediaType: 'image/jpeg', base64: 'AAAA' }] });
    });

    it('sends multiple page images in order', async () => {
      const fetchMock = vi.fn(async (_url: string, _init: { body: string }) => ({ ok: true, json: async () => ({ positions: [] }) }));
      vi.stubGlobal('fetch', fetchMock);

      await runVisionExtract([page('data:image/jpeg;base64,AAAA'), page('data:image/jpeg;base64,BBBB')]);

      const [, init] = fetchMock.mock.calls[0];
      expect(JSON.parse(init.body).images).toEqual([
        { mediaType: 'image/jpeg', base64: 'AAAA' },
        { mediaType: 'image/jpeg', base64: 'BBBB' },
      ]);
    });

    it('throws RateLimitedError on a plain 429 (no distinguishing body)', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 429 })));
      await expect(runVisionExtract([page('data:image/jpeg;base64,AAAA')])).rejects.toBeInstanceOf(RateLimitedError);
    });

    it("throws RateLimitedError on 429 with error: 'rate_limited' (the per-IP bucket)", async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 429, json: async () => ({ error: 'rate_limited' }) })));
      await expect(runVisionExtract([page('data:image/jpeg;base64,AAAA')])).rejects.toBeInstanceOf(RateLimitedError);
    });

    it("throws CapacityExhaustedError on 429 with error: 'capacity_exhausted' (the shared global bucket)", async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 429, json: async () => ({ error: 'capacity_exhausted' }) })));
      await expect(runVisionExtract([page('data:image/jpeg;base64,AAAA')])).rejects.toBeInstanceOf(CapacityExhaustedError);
    });

    it('throws ImagesTooLargeError on 413', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 413 })));
      await expect(runVisionExtract([page('data:image/jpeg;base64,AAAA')])).rejects.toBeInstanceOf(ImagesTooLargeError);
    });

    it('throws a generic error on any other failure status', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 503 })));
      await expect(runVisionExtract([page('data:image/jpeg;base64,AAAA')])).rejects.toThrow('vision_extract_failed_503');
    });
  });
});
