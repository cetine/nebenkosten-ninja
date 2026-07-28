import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import Stripe from 'stripe';
import { createCheckout, verifySession } from '../core';

const ORIGIN = 'https://nebenkosten.ninja';

// Stand-ins for the real Stripe client used by the 'checkout branding' and
// 'verifySession error handling' suites below. Both are reassigned per test
// (captureSessionParams() / mockRejectedValueOnce()); they stay no-op mocks
// the demo-mode suite above never touches (it short-circuits before
// `new Stripe(...)` is ever called).
const stripeSessionsCreate = vi.fn();
const stripeSessionsRetrieve = vi.fn();
vi.mock('stripe', () => {
  // Minimal stand-ins for the real Stripe SDK error hierarchy (Stripe.errors.*),
  // just enough for `error instanceof Stripe.errors.StripeInvalidRequestError`
  // and `.code` to behave like the real thing.
  class StripeErrorMock extends Error {
    code?: string;
    constructor(raw: { message: string; code?: string }) {
      super(raw.message);
      this.code = raw.code;
    }
  }
  class StripeInvalidRequestErrorMock extends StripeErrorMock {}
  class StripeConnectionErrorMock extends StripeErrorMock {}

  class StripeMock {
    static errors = {
      StripeError: StripeErrorMock,
      StripeInvalidRequestError: StripeInvalidRequestErrorMock,
      StripeConnectionError: StripeConnectionErrorMock,
    };
    checkout = { sessions: { create: stripeSessionsCreate, retrieve: stripeSessionsRetrieve } };
    promotionCodes = { list: vi.fn().mockResolvedValue({ data: [] }) };
  }
  return { default: StripeMock };
});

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

/**
 * Exercises the checkout-branding parameters passed to Stripe. These only affect
 * the checkout page header (display_name) and revenue tagging (metadata.product) —
 * both are asserted directly against the params handed to
 * stripe.checkout.sessions.create.
 */
describe('checkout branding', () => {
  const original = process.env.STRIPE_SECRET_KEY;
  beforeEach(() => { process.env.STRIPE_SECRET_KEY = 'sk_test_dummy'; });
  afterEach(() => { if (original !== undefined) process.env.STRIPE_SECRET_KEY = original; else delete process.env.STRIPE_SECRET_KEY; });

  /** Mocks the Stripe client, calls createCheckout, and returns the params
   *  handed to stripe.checkout.sessions.create. */
  async function captureSessionParams(create: ReturnType<typeof vi.fn>): Promise<Stripe.Checkout.SessionCreateParams> {
    stripeSessionsCreate.mockImplementation(create);
    await createCheckout(ORIGIN);
    return create.mock.calls[0][0];
  }

  it('sendet den Produktnamen als Checkout-Branding', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'cs_test_1', url: 'https://checkout.stripe.com/x' });
    const params = await captureSessionParams(create);
    expect(params.branding_settings).toEqual({ display_name: 'Nebenkosten-Ninja' });
  });

  it('markiert die Session weiterhin als Nebenkosten-Ninja-Umsatz', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'cs_test_1', url: 'https://checkout.stripe.com/x' });
    const params = await captureSessionParams(create);
    expect(params.metadata?.product).toBe('nebenkosten-ninja');
  });
});

/**
 * Three-state contract (bestätigt / abgelehnt / unbekannt): a made-up or
 * expired session id must resolve to 'abgelehnt' ({ paid: false }), NOT to a
 * thrown error that api/verify.ts would turn into a 500 ("unbekannt") — that
 * distinction is what lets the client delete an orphaned/forged unlock claim
 * instead of telling the user "temporary connection issue, your purchase
 * isn't lost" forever. A genuine Stripe infrastructure error must still throw.
 */
describe('verifySession error handling (live mode)', () => {
  const original = process.env.STRIPE_SECRET_KEY;
  beforeEach(() => { process.env.STRIPE_SECRET_KEY = 'sk_test_dummy'; });
  afterEach(() => { if (original !== undefined) process.env.STRIPE_SECRET_KEY = original; else delete process.env.STRIPE_SECRET_KEY; });

  it('treats an unknown/non-existent session id as a clean rejection, not a thrown error', async () => {
    stripeSessionsRetrieve.mockRejectedValueOnce(
      new Stripe.errors.StripeInvalidRequestError({
        message: 'No such checkout session: \'cs_test_doesnotexist\'',
        code: 'resource_missing',
      }),
    );
    await expect(verifySession('cs_test_doesnotexist')).resolves.toEqual({ paid: false, demo: false });
  });

  it('does NOT swallow a genuine Stripe infrastructure error', async () => {
    const connectionError = new Stripe.errors.StripeConnectionError({ message: 'network unreachable' });
    stripeSessionsRetrieve.mockRejectedValueOnce(connectionError);
    await expect(verifySession('cs_test_whatever')).rejects.toThrow(connectionError);
  });

  it('does NOT treat an invalid-request error with a different code as a rejection', async () => {
    // Guards against a too-broad catch: only resource_missing means "no such
    // session", not just "any StripeInvalidRequestError".
    const otherError = new Stripe.errors.StripeInvalidRequestError({
      message: 'Invalid API Key provided',
      code: 'api_key_expired',
    });
    stripeSessionsRetrieve.mockRejectedValueOnce(otherError);
    await expect(verifySession('cs_test_whatever')).rejects.toThrow(otherError);
  });
});
