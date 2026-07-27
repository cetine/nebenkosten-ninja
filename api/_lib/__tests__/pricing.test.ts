import { describe, it, expect } from 'vitest';
import {
  PRICE_EUR_CENTS, PROMO, PROMO_PRICE_EUR_CENTS, PROMO_PRICE_LABEL,
  isPromoActive, matchesPromoCode,
} from '../pricing';

describe('promo pricing', () => {
  it('discounts the base price by the promo percentage', () => {
    expect(PROMO.percentOff).toBe(20);
    expect(PROMO_PRICE_EUR_CENTS).toBe(Math.round(PRICE_EUR_CENTS * 0.8));
    expect(PROMO_PRICE_EUR_CENTS).toBe(792);
    expect(PROMO_PRICE_LABEL).toBe('7,92 €');
  });

  it('is active before and through the last day, inactive after', () => {
    expect(isPromoActive(new Date('2026-07-15T10:00:00Z'))).toBe(true);
    expect(isPromoActive(new Date('2026-08-31T12:00:00Z'))).toBe(true);
    expect(isPromoActive(new Date('2026-09-02T00:00:00Z'))).toBe(false);
  });

  it('matches the code case-insensitively and trimmed', () => {
    expect(matchesPromoCode('SOMMER20')).toBe(true);
    expect(matchesPromoCode('  sommer20 ')).toBe(true);
    expect(matchesPromoCode('WINTER20')).toBe(false);
    expect(matchesPromoCode('')).toBe(false);
  });
});
