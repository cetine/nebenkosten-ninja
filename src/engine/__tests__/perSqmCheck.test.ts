import { describe, it, expect } from 'vitest';
import { perSqmCheck } from '../rules/perSqmCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(category: string, amount: number, sqm: number, months = 12): UserInput {
  return {
    positions: [{ id: '1', category, amount }],
    apartmentSizeSqm: sqm,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: months === 12 ? '31.12.2024' : '30.06.2024',
    billingPeriodMonths: months,
  };
}

describe('perSqmCheck', () => {
  it('returns ok for amount within normal range', () => {
    // Heizkosten avg 1.03/sqm, 80sqm => 82.40 is normal
    const results = perSqmCheck(makeInput('Heizkosten', 80, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
  });

  it('returns warning when above warning threshold (130%)', () => {
    // Heizkosten avg 1.03/sqm, 80sqm * 1.03 * 1.4 = 115.36
    const results = perSqmCheck(makeInput('Heizkosten', 116, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
  });

  it('returns alert when above alert threshold (170%)', () => {
    // Heizkosten avg 1.03/sqm, 80sqm * 1.03 * 1.8 = 148.32
    const results = perSqmCheck(makeInput('Heizkosten', 150, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('annualizes amounts for partial billing periods', () => {
    // 6 months, 40 EUR => annualized 80 EUR, 80sqm => 1.0/sqm (ok)
    const results = perSqmCheck(makeInput('Heizkosten', 40, 80, 6), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
    expect(results[0].annualizedPerSqm).toBeCloseTo(1.0);
  });

  it('skips positions with no matching benchmark (custom categories)', () => {
    const results = perSqmCheck(makeInput('Verwaltungskosten', 100, 80), BENCHMARKS);
    expect(results).toHaveLength(0);
  });
});
