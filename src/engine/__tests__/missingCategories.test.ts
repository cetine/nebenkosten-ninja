import { describe, it, expect } from 'vitest';
import { missingCategoriesCheck } from '../rules/missingCategories';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(categories: string[]): UserInput {
  return {
    positions: categories.map((c, i) => ({ id: String(i), category: c, amount: 100 })),
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
  };
}

describe('missingCategoriesCheck', () => {
  it('returns empty when all common categories present', () => {
    const results = missingCategoriesCheck(
      makeInput(['Heizkosten', 'Wasser/Abwasser', 'Grundsteuer']),
      BENCHMARKS,
    );
    expect(results).toHaveLength(0);
  });

  it('flags missing Heizkosten', () => {
    const results = missingCategoriesCheck(
      makeInput(['Wasser/Abwasser', 'Grundsteuer']),
      BENCHMARKS,
    );
    const heiz = results.find(r => r.category === 'Heizkosten');
    expect(heiz).toBeDefined();
    expect(heiz!.status).toBe('warning');
  });

  it('flags all three when none present', () => {
    const results = missingCategoriesCheck(makeInput(['Aufzug']), BENCHMARKS);
    expect(results).toHaveLength(3);
  });
});
