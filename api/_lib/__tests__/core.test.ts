import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { createCheckout, verifySession } from '../core';

const ORIGIN = 'https://nebenkosten.ninja';

function sessionIdOf(url: string): string {
  return new URL(url).searchParams.get('session_id')!;
}

/**
 * Exercises the per-document payment binding through the demo path (no
 * STRIPE_SECRET_KEY): the reportKey must be carried into the session and echoed
 * back by verifySession, so the client can prove a payment belongs to one bill.
 */
describe('checkout/verify per-document binding (demo mode)', () => {
  const original = process.env.STRIPE_SECRET_KEY;
  beforeEach(() => { delete process.env.STRIPE_SECRET_KEY; });
  afterEach(() => { if (original !== undefined) process.env.STRIPE_SECRET_KEY = original; });

  it('encodes the reportKey into the demo session and round-trips it', async () => {
    const { url, demo } = await createCheckout(ORIGIN, undefined, 'abc123');
    expect(demo).toBe(true);
    const sessionId = sessionIdOf(url);
    expect(sessionId.startsWith('demo_abc123.')).toBe(true);
    expect(await verifySession(sessionId)).toMatchObject({ paid: true, reportKey: 'abc123' });
  });

  it('keeps each checkout bound to its own report', async () => {
    const a = sessionIdOf((await createCheckout(ORIGIN, undefined, 'billA')).url);
    const b = sessionIdOf((await createCheckout(ORIGIN, undefined, 'billB')).url);
    expect((await verifySession(a)).reportKey).toBe('billA');
    expect((await verifySession(b)).reportKey).toBe('billB');
  });

  it('still works without a reportKey (legacy / unbound)', async () => {
    const sessionId = sessionIdOf((await createCheckout(ORIGIN)).url);
    expect(sessionId.startsWith('demo_.')).toBe(true);
    const result = await verifySession(sessionId);
    expect(result.paid).toBe(true);
    expect(result.reportKey).toBeUndefined();
  });

  it('truncates an over-long reportKey to the Stripe metadata cap', async () => {
    const sessionId = sessionIdOf((await createCheckout(ORIGIN, undefined, 'x'.repeat(200))).url);
    expect((await verifySession(sessionId)).reportKey).toHaveLength(64);
  });
});
