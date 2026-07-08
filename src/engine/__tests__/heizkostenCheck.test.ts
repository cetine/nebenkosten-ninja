import { describe, it, expect } from 'vitest';
import { heizkostenCheck } from '../rules/heizkostenCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(overrides: Partial<UserInput> = {}): UserInput {
  return {
    positions: [
      { id: '1', category: 'Heizkosten', amount: 900 },
      { id: '2', category: 'Warmwasser', amount: 300 },
    ],
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
    ...overrides,
  };
}

describe('heizkostenCheck', () => {
  it('returns nothing when the consumption share is not provided', () => {
    expect(heizkostenCheck(makeInput(), BENCHMARKS)).toHaveLength(0);
  });

  it('returns nothing when the share is within the 50-70 % corridor', () => {
    expect(
      heizkostenCheck(makeInput({ heatingConsumptionSharePercent: 60 }), BENCHMARKS)
    ).toHaveLength(0);
  });

  it('accepts the corridor boundaries 50 and 70', () => {
    expect(
      heizkostenCheck(makeInput({ heatingConsumptionSharePercent: 50 }), BENCHMARKS)
    ).toHaveLength(0);
    expect(
      heizkostenCheck(makeInput({ heatingConsumptionSharePercent: 70 }), BENCHMARKS)
    ).toHaveLength(0);
  });

  it('flags a share below 50 % with the 15 % Kürzungsrecht saving', () => {
    const results = heizkostenCheck(
      makeInput({ heatingConsumptionSharePercent: 30 }),
      BENCHMARKS
    );
    expect(results).toHaveLength(1);
    expect(results[0].ruleId).toBe('heizkostenShare');
    expect(results[0].status).toBe('warning');
    expect(results[0].legalRef).toContain('HeizkostenV');
    // 15 % of (900 + 300) = 180
    expect(results[0].savingPotentialEur).toBe(180);
  });

  it('flags a share above 70 %', () => {
    const results = heizkostenCheck(
      makeInput({ heatingConsumptionSharePercent: 100 }),
      BENCHMARKS
    );
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
  });

  it('returns nothing when no heating position is present', () => {
    const results = heizkostenCheck(
      makeInput({
        positions: [{ id: '1', category: 'Grundsteuer', amount: 200 }],
        heatingConsumptionSharePercent: 30,
      }),
      BENCHMARKS
    );
    expect(results).toHaveLength(0);
  });
});
