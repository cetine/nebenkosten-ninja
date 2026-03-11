import { describe, it, expect } from 'vitest';
import { totalCheck } from '../rules/totalCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(amounts: number[], sqm: number, months = 12): UserInput {
  return {
    positions: amounts.map((a, i) => ({ id: String(i), category: `Cat${i}`, amount: a })),
    apartmentSizeSqm: sqm,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: months,
  };
}

describe('totalCheck', () => {
  it('returns ok when total is within normal range', () => {
    // 2.88 * 80 = 230.40 avg. Use 200.
    const results = totalCheck(makeInput([100, 50, 50], 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
  });

  it('returns warning when total exceeds 130% of avg', () => {
    // 2.88 * 80 * 1.35 = 311.04. Use 320.
    const results = totalCheck(makeInput([200, 80, 40], 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
  });

  it('returns alert when total exceeds 170% of avg', () => {
    // 2.88 * 80 * 1.75 = 403.20. Use 420.
    const results = totalCheck(makeInput([300, 80, 40], 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('annualizes for partial periods', () => {
    // 6 months, 100 EUR total => annualized 200 EUR, 80sqm => 2.5/sqm (ok)
    const results = totalCheck(makeInput([60, 40], 80, 6), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
  });
});
