import { describe, it, expect } from 'vitest';
import { totalCheck } from '../rules/totalCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(
  positions: Array<{ category: string; amount: number }>,
  sqm: number,
  months = 12
): UserInput {
  return {
    positions: positions.map((p, i) => ({ id: String(i), ...p })),
    apartmentSizeSqm: sqm,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: months,
  };
}

// Heizkosten (1.03) + Grundsteuer (0.19) → expected 1.22 EUR/m²/month.
// For 80 m² / 12 months: average annual total = 1.22 * 80 * 12 = 1171.20 EUR.
describe('totalCheck', () => {
  it('compares against the sum of benchmarks for present categories', () => {
    const results = totalCheck(
      makeInput([{ category: 'Heizkosten', amount: 1000 }, { category: 'Grundsteuer', amount: 170 }], 80),
      BENCHMARKS
    );
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
    expect(results[0].benchmarkPerSqm).toBeCloseTo(1.22, 2);
  });

  it('returns warning above 130% of the expected total', () => {
    // ratio 1.4: 1171.20 * 1.4 ≈ 1640
    const results = totalCheck(
      makeInput([{ category: 'Heizkosten', amount: 1400 }, { category: 'Grundsteuer', amount: 245 }], 80),
      BENCHMARKS
    );
    expect(results[0].status).toBe('warning');
  });

  it('returns alert above 170% of the expected total', () => {
    // ratio 1.8: 1171.20 * 1.8 ≈ 2108
    const results = totalCheck(
      makeInput([{ category: 'Heizkosten', amount: 1800 }, { category: 'Grundsteuer', amount: 310 }], 80),
      BENCHMARKS
    );
    expect(results[0].status).toBe('alert');
  });

  it('normalizes partial billing periods', () => {
    // 6 months: 1.22 * 80 * 6 = 585.60 EUR average
    const results = totalCheck(
      makeInput([{ category: 'Heizkosten', amount: 500 }, { category: 'Grundsteuer', amount: 85 }], 80, 6),
      BENCHMARKS
    );
    expect(results[0].status).toBe('ok');
  });

  it('falls back to the national total when no category is recognized', () => {
    const results = totalCheck(
      makeInput([{ category: 'Unbekannt', amount: 200 }], 80),
      BENCHMARKS
    );
    expect(results[0].status).toBe('ok');
    expect(results[0].benchmarkPerSqm).toBeCloseTo(2.88, 2);
  });
});
