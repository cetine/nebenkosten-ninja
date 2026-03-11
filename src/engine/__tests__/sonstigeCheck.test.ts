import { describe, it, expect } from 'vitest';
import { sonstigeCheck } from '../rules/sonstigeCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(categories: string[]): UserInput {
  return {
    positions: categories.map((c, i) => ({ id: String(i), category: c, amount: 50 })),
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
  };
}

describe('sonstigeCheck', () => {
  it('returns empty when no Sonstige position', () => {
    const results = sonstigeCheck(makeInput(['Heizkosten']), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('returns warning when Sonstige Betriebskosten present', () => {
    const results = sonstigeCheck(makeInput(['Heizkosten', 'Sonstige Betriebskosten']), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
    expect(results[0].details).toContain('Mietvertrag');
  });
});
