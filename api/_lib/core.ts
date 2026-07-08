import Stripe from 'stripe';
import { PRICE_EUR_CENTS, PRODUCT_NAME, PRODUCT_DESCRIPTION } from './pricing.js';

export { PRICE_EUR_CENTS, PRODUCT_NAME, PRODUCT_DESCRIPTION };

export type CheckoutResult = { url: string; demo: boolean };
export type VerifyResult = { paid: boolean; demo: boolean };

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
export async function createCheckout(origin: string, promoCode?: string): Promise<CheckoutResult> {
  const stripe = getStripe();

  if (!stripe) {
    const demoId = `demo_${Math.random().toString(36).slice(2, 10)}`;
    return { url: `${origin}/?session_id=${demoId}`, demo: true };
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
    // Codes are entered in our own field and applied here server-side. We do
    // NOT set allow_promotion_codes: Stripe's field rejects 100 % codes in live
    // mode, and two entry points would confuse users.
    ...(promotionCodeId ? { discounts: [{ promotion_code: promotionCodeId }] } : {}),
    // Tag the session (shared account → revenue split + verify guard).
    metadata: { product: PRODUCT_TAG },
    payment_intent_data: {
      description: PRODUCT_NAME,
      metadata: { product: PRODUCT_TAG },
      ...(suffix ? { statement_descriptor_suffix: suffix } : {}),
    },
    custom_text: {
      submit: {
        message:
          'Mit dem Kauf stimmen Sie der sofortigen Bereitstellung des digitalen Inhalts zu; '
          + 'Ihr Widerrufsrecht erlischt damit (§356 Abs. 5 BGB). '
          + 'Unabhängig davon gilt unsere 14-Tage-Geld-zurück-Garantie.',
      },
    },
  });

  if (!session.url) {
    throw new Error('Stripe session has no URL');
  }
  return { url: session.url, demo: false };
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
    return { paid: sessionId.startsWith('demo_'), demo: true };
  }
  if (sessionId.startsWith('demo_')) {
    return { paid: false, demo: false };
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  // 'no_payment_required' covers a 0 € total from a 100 % promotion code. It is
  // only reachable via a valid code because the line-item amount is fixed
  // server-side — the customer cannot set the price to zero themselves.
  const settled = session.payment_status === 'paid' || session.payment_status === 'no_payment_required';
  const paid = settled && session.metadata?.product === PRODUCT_TAG;
  return { paid, demo: false };
}
