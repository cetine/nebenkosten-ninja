import Stripe from 'stripe';
import { PRICE_EUR_CENTS, PRODUCT_NAME, PRODUCT_DESCRIPTION } from './pricing.js';

export { PRICE_EUR_CENTS, PRODUCT_NAME, PRODUCT_DESCRIPTION };

export type CheckoutResult = { url: string; demo: boolean };
/** `reportKey` echoes the document fingerprint the session was paid for, so the
 *  client can confirm a payment belongs to the report currently being viewed. */
export type VerifyResult = { paid: boolean; demo: boolean; reportKey?: string };

/** Stripe metadata values are capped; a reportKey is a short base36 hash. */
const MAX_REPORT_KEY = 64;

function sanitizeReportKey(reportKey?: string): string | undefined {
  const trimmed = reportKey?.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, MAX_REPORT_KEY);
}

/** Demo session ids carry the reportKey inline so the whole flow stays testable
 *  without Stripe: `demo_<reportKey>.<rand>`. reportKey is base36 (no dots). */
function parseDemoReportKey(sessionId: string): string | undefined {
  const rest = sessionId.slice('demo_'.length);
  const rk = rest.split('.')[0];
  return rk || undefined;
}

/** Thrown when the customer entered a promo code that isn't valid/active. */
export class InvalidPromoError extends Error {
  constructor() {
    super('invalid_promo');
    this.name = 'InvalidPromoError';
  }
}

/**
 * Tags every session so it can be told apart from other products on the SAME
 * Stripe account (this account is shared with Vertragsklar). Used for revenue
 * reporting AND as a security guard in verifySession — a paid session id from a
 * different product must not unlock this one.
 */
const PRODUCT_TAG = 'nebenkosten-ninja';

function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}

/**
 * Optional card statement-descriptor suffix (e.g. "NEBENKOSTEN"). Only set it
 * once a statement_descriptor_prefix is configured in the Stripe dashboard,
 * otherwise Stripe rejects the session. Left unset by default so a shared
 * account keeps working out of the box. See docs/stripe-go-live.md.
 */
function statementDescriptorSuffix(): string | undefined {
  const raw = process.env.STRIPE_STATEMENT_SUFFIX?.trim();
  if (!raw) return undefined;
  // Stripe forbids < > \ ' " * and caps the combined descriptor at 22 chars.
  return raw.replace(/[<>\\'"*]/g, '').slice(0, 10) || undefined;
}

/**
 * Looks up an active promotion code by its customer-facing string and returns
 * its id, or null if the string is empty. Throws InvalidPromoError if a
 * non-empty code doesn't match an active promotion code.
 *
 * We apply promo codes server-side (via `discounts`) rather than Stripe's
 * `allow_promotion_codes` field: in live mode Stripe refuses to let a manually
 * entered code reduce the total to exactly 0 €, but a server-applied discount
 * (100 % founder code → "Complete order") works. See docs/stripe-go-live.md.
 */
async function resolvePromotionCode(stripe: Stripe, code: string | undefined): Promise<string | null> {
  const trimmed = code?.trim();
  if (!trimmed) return null;
  const matches = await stripe.promotionCodes.list({ code: trimmed, active: true, limit: 1 });
  const promo = matches.data[0];
  if (!promo) throw new InvalidPromoError();
  return promo.id;
}

/**
 * Creates a Stripe Checkout session for the one-time unlock (PRICE_EUR_CENTS),
 * optionally applying a promo code (server-side). Without STRIPE_SECRET_KEY
 * (local dev / demo) it short-circuits to the success URL with a demo session
 * id, so the whole flow stays testable.
 */
export async function createCheckout(origin: string, promoCode?: string, reportKey?: string): Promise<CheckoutResult> {
  const stripe = getStripe();
  const key = sanitizeReportKey(reportKey);

  if (!stripe) {
    const rand = Math.random().toString(36).slice(2, 10);
    return { url: `${origin}/?session_id=demo_${key ?? ''}.${rand}`, demo: true };
  }

  const promotionCodeId = await resolvePromotionCode(stripe, promoCode);
  const suffix = statementDescriptorSuffix();

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: PRICE_EUR_CENTS,
          product_data: {
            name: PRODUCT_NAME,
            description: PRODUCT_DESCRIPTION,
          },
        },
      },
    ],
    success_url: `${origin}/?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/?canceled=1`,
    locale: 'de',
    // Setzt nur die Kopfzeile der Checkout-Seite. Beleg-E-Mail und Kontoauszug
    // tragen den Account-Namen bzw. den Descriptor-Prefix — beides Dashboard,
    // siehe docs/stripe-go-live.md.
    branding_settings: { display_name: 'Nebenkosten-Ninja' },
    // Codes are entered in our own field and applied here server-side. We do
    // NOT set allow_promotion_codes: Stripe's field rejects 100 % codes in live
    // mode, and two entry points would confuse users.
    ...(promotionCodeId ? { discounts: [{ promotion_code: promotionCodeId }] } : {}),
    // Tag the session (shared account → revenue split + verify guard) and bind
    // it to the specific report so a payment can't be reused for another bill.
    metadata: { product: PRODUCT_TAG, ...(key ? { reportKey: key } : {}) },
    payment_intent_data: {
      description: PRODUCT_NAME,
      metadata: { product: PRODUCT_TAG, ...(key ? { reportKey: key } : {}) },
      ...(suffix ? { statement_descriptor_suffix: suffix } : {}),
    },
    custom_text: {
      submit: {
        message:
          'Mit dem Kauf stimmen Sie der sofortigen Bereitstellung des digitalen Inhalts zu; '
          + 'Ihr Widerrufsrecht erlischt damit (§356 Abs. 5 BGB).',
      },
    },
  });

  if (!session.url) {
    throw new Error('Stripe session has no URL');
  }
  return { url: session.url, demo: false };
}

/**
 * Retrieves a checkout session, distinguishing "this session id does not
 * exist" (Stripe's `resource_missing` error) from every other failure.
 *
 * Three-state contract (bestätigt / abgelehnt / unbekannt): a made-up,
 * expired, or already-expired-and-purged session id must resolve to a clean
 * *rejection* (null → the caller returns `{ paid: false }`), not to a thrown
 * error that api/verify.ts turns into a 500 ("unbekannt"). Confusing the two
 * matters: a forged or orphaned unlock claim would otherwise never be
 * deleted, and the customer would read "temporary connection issue, your
 * purchase isn't lost" indefinitely for a session that never existed.
 *
 * Only Stripe's specific `resource_missing` error code counts as "no such
 * session" — checked via the machine-readable code, never the human-readable
 * message. Every other error (wrong/expired API key, network failure, rate
 * limit, Stripe outage, ...) is rethrown unchanged and still surfaces as the
 * 500 that "unbekannt" is meant for.
 */
async function retrieveSession(stripe: Stripe, sessionId: string): Promise<Stripe.Checkout.Session | null> {
  try {
    return await stripe.checkout.sessions.retrieve(sessionId);
  } catch (error: unknown) {
    if (error instanceof Stripe.errors.StripeInvalidRequestError && error.code === 'resource_missing') {
      return null;
    }
    throw error;
  }
}

/**
 * Verifies that a checkout session was actually paid AND belongs to this
 * product. The product-tag check matters because the Stripe account is shared
 * with Vertragsklar: a genuinely-paid session from another product must not
 * unlock the Nebenkosten-Ninja report. Demo ids only count without a live key.
 */
export async function verifySession(sessionId: string): Promise<VerifyResult> {
  const stripe = getStripe();

  if (!stripe) {
    const paid = sessionId.startsWith('demo_');
    return { paid, demo: true, reportKey: paid ? parseDemoReportKey(sessionId) : undefined };
  }
  if (sessionId.startsWith('demo_')) {
    return { paid: false, demo: false };
  }

  const session = await retrieveSession(stripe, sessionId);
  if (!session) return { paid: false, demo: false };

  // 'no_payment_required' covers a 0 € total from a 100 % promotion code. It is
  // only reachable via a valid code because the line-item amount is fixed
  // server-side — the customer cannot set the price to zero themselves.
  const settled = session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
  const paid = settled && session.metadata?.product === PRODUCT_TAG;
  const reportKey = typeof session.metadata?.reportKey === 'string' ? session.metadata.reportKey : undefined;
  return { paid, demo: false, reportKey };
}
