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
  'Vollständiger Prüfbericht Ihrer Nebenkostenabrechnung inkl. Widerspruchsbrief';
