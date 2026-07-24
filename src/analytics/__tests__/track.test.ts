import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { scoreBucket, getVisitId, track, trackError } from '../track';

function makeSessionStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => (store.has(k) ? (store.get(k) as string) : null),
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => { store.clear(); },
  };
}

beforeEach(() => {
  vi.stubGlobal('sessionStorage', makeSessionStorage());
  vi.stubGlobal('crypto', { randomUUID: () => '11111111-1111-4111-8111-111111111111' });
  vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Macintosh)', sendBeacon: vi.fn(() => true) });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('scoreBucket', () => {
  it('maps scores to coarse bands at the 80 / 55 thresholds', () => {
    expect(scoreBucket(100)).toBe('gruen');
    expect(scoreBucket(80)).toBe('gruen');
    expect(scoreBucket(79)).toBe('gelb');
    expect(scoreBucket(55)).toBe('gelb');
    expect(scoreBucket(54)).toBe('rot');
    expect(scoreBucket(5)).toBe('rot');
  });
});

describe('getVisitId', () => {
  it('is stable within a session', () => {
    const a = getVisitId();
    const b = getVisitId();
    expect(a).toBe(b);
    expect(a).toBe('11111111-1111-4111-8111-111111111111');
  });
});

describe('track', () => {
  it('sends an anonymous event via sendBeacon with a stable visit id, device and whitelisted meta', async () => {
    const beacon = vi.fn((_url: string, _data?: Blob) => true);
    vi.stubGlobal('navigator', { userAgent: 'iPhone', sendBeacon: beacon });

    track('results_shown', { positions: 3, score: 'gruen' });

    expect(beacon).toHaveBeenCalledTimes(1);
    const [url, blob] = beacon.mock.calls[0];
    expect(url).toBe('/api/track');
    expect(blob).toBeInstanceOf(Blob);

    const payload = JSON.parse(await (blob as Blob).text());
    expect(payload).toMatchObject({
      kind: 'event',
      event: 'results_shown',
      visitId: '11111111-1111-4111-8111-111111111111',
      meta: { device: 'mobile', positions: 3, score: 'gruen' },
    });
  });

  it('never throws when the browser transport is unavailable', () => {
    vi.stubGlobal('navigator', undefined);
    vi.stubGlobal('fetch', undefined);
    expect(() => track('check_started')).not.toThrow();
    expect(() => trackError('boom', 'msg', 'loc')).not.toThrow();
  });
});
