/**
 * Single source of truth for the paid-tier price.
 * Imported by the Stripe checkout (api/_lib/core.ts) AND the frontend copy
 * (src/i18n/de.ts) so the charged amount and the advertised price can never drift.
 */
export const PRICE_EUR_CENTS = 990;

export const PRICE_LABEL = `${(PRICE_EUR_CENTS / 100).toLocaleString('de-DE', {
  minimumFractionDigits: PRICE_EUR_CENTS % 100 === 0 ? 0 : 2,
  maximumFractionDigits: 2,
})} €`;

export const PRODUCT_NAME = 'Nebenkosten-Ninja Komplett-Report';
export const PRODUCT_DESCRIPTION =
  'Vollständiger Prüfbericht einer Nebenkostenabrechnung inkl. Widerspruchsbrief (eine Auswertung)';

/**
 * Time-limited launch promo. The matching Stripe coupon (same code, percent_off, expiry) is the
 * source of truth for the actual charge; this config only drives the on-site display + preview.
 */
export const PROMO = {
  code: 'SOMMER20',
  percentOff: 20,
  /** Inclusive last day the promo is shown / applied (Europe/Berlin). */
  validUntil: '2026-08-31',
} as const;

export const PROMO_PRICE_EUR_CENTS = Math.round(PRICE_EUR_CENTS * (1 - PROMO.percentOff / 100));

export const PROMO_PRICE_LABEL = `${(PROMO_PRICE_EUR_CENTS / 100).toLocaleString('de-DE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})} €`;

/** Whether the promo is still running at `now` (inclusive of the last day, Berlin time). */
export function isPromoActive(now: Date): boolean {
  return now.getTime() <= Date.parse(`${PROMO.validUntil}T23:59:59+02:00`);
}

/** Whether an entered code matches the active promo (case-insensitive, trimmed). */
export function matchesPromoCode(input: string): boolean {
  return input.trim().toUpperCase() === PROMO.code;
}
