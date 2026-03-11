import { describe, it, expect } from 'vitest';
import { validateInput, calculateMonths } from '../validate';
import type { UserInput } from '../types';

const validInput: UserInput = {
  positions: [{ id: '1', category: 'Heizkosten', amount: 100 }],
  apartmentSizeSqm: 80,
  persons: 2,
  billingPeriodStart: '01.01.2024',
  billingPeriodEnd: '31.12.2024',
  billingPeriodMonths: 12,
};

describe('calculateMonths', () => {
  it('returns 12 for Jan 1 to Dec 31 of same year', () => {
    expect(calculateMonths('01.01.2024', '31.12.2024')).toBe(12);
  });

  it('returns 6 for Jan 1 to Jun 30', () => {
    expect(calculateMonths('01.01.2024', '30.06.2024')).toBe(6);
  });

  it('returns 1 for same month', () => {
    expect(calculateMonths('01.03.2024', '31.03.2024')).toBe(1);
  });

  it('returns 14 for a 14-month period across years', () => {
    expect(calculateMonths('01.01.2024', '28.02.2025')).toBe(14);
  });

  it('returns 0 for invalid dates', () => {
    expect(calculateMonths('invalid', '31.12.2024')).toBe(0);
  });
});

describe('validateInput', () => {
  it('returns no errors for valid input', () => {
    expect(validateInput(validInput)).toHaveLength(0);
  });

  it('returns error for zero sqm', () => {
    const errors = validateInput({ ...validInput, apartmentSizeSqm: 0 });
    expect(errors.some(e => e.field === 'apartmentSizeSqm')).toBe(true);
  });

  it('returns error for sqm over 1000', () => {
    const errors = validateInput({ ...validInput, apartmentSizeSqm: 1001 });
    expect(errors.some(e => e.field === 'apartmentSizeSqm')).toBe(true);
  });

  it('returns error for zero persons', () => {
    const errors = validateInput({ ...validInput, persons: 0 });
    expect(errors.some(e => e.field === 'persons')).toBe(true);
  });

  it('returns error for empty positions', () => {
    const errors = validateInput({ ...validInput, positions: [] });
    expect(errors.some(e => e.field === 'positions')).toBe(true);
  });

  it('returns error for negative amount', () => {
    const errors = validateInput({
      ...validInput,
      positions: [{ id: '1', category: 'Heizkosten', amount: -5 }],
    });
    expect(errors.some(e => e.field === 'position.1.amount')).toBe(true);
  });

  it('returns error when end date is before start date', () => {
    const errors = validateInput({
      ...validInput,
      billingPeriodStart: '01.06.2024',
      billingPeriodEnd: '01.01.2024',
    });
    expect(errors.some(e => e.field === 'billingPeriodEnd')).toBe(true);
  });
});
