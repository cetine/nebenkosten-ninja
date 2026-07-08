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

// Heizkosten benchmark (Spiegel 2024): 1.05 EUR/m²/MONTH → for 80 m² and
// 12 months the average annual total is 1.05 * 80 * 12 = 1008 EUR.
describe('perSqmCheck', () => {
  it('returns ok for a realistic annual amount near the average', () => {
    const results = perSqmCheck(makeInput('Heizkosten', 1008, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
    expect(results[0].actualPerSqm).toBeCloseTo(1.05, 2);
    expect(results[0].savingPotentialEur).toBeUndefined();
  });

  it('returns warning when above 130% of the monthly benchmark', () => {
    // ratio 1.4: 1008 * 1.4 ≈ 1411 EUR/year
    const results = perSqmCheck(makeInput('Heizkosten', 1411, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
    expect(results[0].savingPotentialEur).toBeGreaterThan(0);
  });

  it('returns alert when above 170% of the monthly benchmark', () => {
    // ratio 1.8: 1008 * 1.8 ≈ 1814 EUR/year
    const results = perSqmCheck(makeInput('Heizkosten', 1814, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
    // excess over average: 1814 - 1008 = 806 EUR
    expect(results[0].savingPotentialEur).toBe(806);
  });

  it('normalizes partial billing periods to monthly values', () => {
    // 6 months, 500 EUR → 500 / 6 / 80 ≈ 1.04 EUR/m²/month (ok)
    const results = perSqmCheck(makeInput('Heizkosten', 500, 80, 6), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
    expect(results[0].annualizedPerSqm).toBeCloseTo(1.04, 2);
  });

  it('skips positions with no matching benchmark (custom categories)', () => {
    const results = perSqmCheck(makeInput('Verwaltungskosten', 100, 80), BENCHMARKS);
    expect(results).toHaveLength(0);
  });
});
