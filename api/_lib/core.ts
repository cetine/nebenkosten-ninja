import Stripe from 'stripe';

export const PRICE_EUR_CENTS = 500;
export const PRODUCT_NAME = 'Nebenkosten-Ninja Komplett-Report';
export const PRODUCT_DESCRIPTION =
  'Vollständiger Prüfbericht Ihrer Nebenkostenabrechnung inkl. Widerspruchsbrief';

export type CheckoutResult = { url: string; demo: boolean };
export type VerifyResult = { paid: boolean; demo: boolean };

function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  return new Stripe(key);
}

/**
 * Creates a Stripe Checkout session for the one-time 5 € unlock.
 * Without STRIPE_SECRET_KEY (local dev / demo) it short-circuits to the
 * success URL with a demo session id, so the whole flow stays testable.
 */
export async function createCheckout(origin: string): Promise<CheckoutResult> {
  const stripe = getStripe();

  if (!stripe) {
    const demoId = `demo_${Math.random().toString(36).slice(2, 10)}`;
    return { url: `${origin}/?session_id=${demoId}`, demo: true };
  }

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

/** Verifies that a checkout session was actually paid. Demo ids only count without a live key. */
export async function verifySession(sessionId: string): Promise<VerifyResult> {
  const stripe = getStripe();

  if (!stripe) {
    return { paid: sessionId.startsWith('demo_'), demo: true };
  }
  if (sessionId.startsWith('demo_')) {
    return { paid: false, demo: false };
  }

  const session = await stripe.checkout.sessions.retrieve(sessionId);
  return { paid: session.payment_status === 'paid', demo: false };
}
