import { describe, it, expect } from 'vitest';
import { co2Check } from '../rules/co2Check';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(overrides: Partial<UserInput> = {}): UserInput {
  return {
    positions: [{ id: '1', category: 'Heizkosten', amount: 900 }],
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
    ...overrides,
  };
}

describe('co2Check', () => {
  it('returns nothing when the CO₂ split question was not answered', () => {
    expect(co2Check(makeInput(), BENCHMARKS)).toHaveLength(0);
    expect(co2Check(makeInput({ co2SplitShown: 'unknown' }), BENCHMARKS)).toHaveLength(0);
  });

  it('returns nothing when the statement shows the CO₂ split', () => {
    expect(co2Check(makeInput({ co2SplitShown: 'yes' }), BENCHMARKS)).toHaveLength(0);
  });

  it('warns when the CO₂ split is missing for a period after 2023', () => {
    const results = co2Check(makeInput({ co2SplitShown: 'no' }), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].ruleId).toBe('co2Split');
    expect(results[0].status).toBe('warning');
    expect(results[0].legalRef).toContain('CO2KostAufG');
  });

  it('returns nothing for billing periods that ended before 2023', () => {
    const results = co2Check(
      makeInput({
        billingPeriodStart: '01.01.2022',
        billingPeriodEnd: '31.12.2022',
        co2SplitShown: 'no',
      }),
      BENCHMARKS
    );
    expect(results).toHaveLength(0);
  });

  it('returns nothing when no heating position is present', () => {
    const results = co2Check(
      makeInput({
        positions: [{ id: '1', category: 'Grundsteuer', amount: 200 }],
        co2SplitShown: 'no',
      }),
      BENCHMARKS
    );
    expect(results).toHaveLength(0);
  });
});
