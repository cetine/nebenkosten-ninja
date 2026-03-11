import { describe, it, expect } from 'vitest';
import { billingPeriodCheck } from '../rules/billingPeriod';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(months: number): UserInput {
  return {
    positions: [{ id: '1', category: 'Heizkosten', amount: 100 }],
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: months,
  };
}

describe('billingPeriodCheck', () => {
  it('returns empty for 12-month period', () => {
    const results = billingPeriodCheck(makeInput(12), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('returns empty for period under 12 months', () => {
    const results = billingPeriodCheck(makeInput(8), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('returns warning for period over 12 months', () => {
    const results = billingPeriodCheck(makeInput(14), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
    expect(results[0].legalRef).toContain('556');
  });

  it('returns warning for exactly 13 months', () => {
    const results = billingPeriodCheck(makeInput(13), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
  });
});
