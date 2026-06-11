import { describe, it, expect } from 'vitest';
import { deadlineCheck } from '../rules/deadlineCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(overrides: Partial<UserInput> = {}): UserInput {
  return {
    positions: [{ id: '1', category: 'Heizkosten', amount: 900 }],
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2023',
    billingPeriodEnd: '31.12.2023',
    billingPeriodMonths: 12,
    ...overrides,
  };
}

describe('deadlineCheck', () => {
  it('returns nothing without a received date', () => {
    expect(deadlineCheck(makeInput(), BENCHMARKS)).toHaveLength(0);
  });

  it('returns nothing when received within 12 months after period end', () => {
    const results = deadlineCheck(makeInput({ receivedDate: '15.06.2024' }), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('returns nothing when received exactly on the deadline', () => {
    const results = deadlineCheck(makeInput({ receivedDate: '31.12.2024' }), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('alerts when the statement arrived after the 12-month deadline', () => {
    const results = deadlineCheck(makeInput({ receivedDate: '15.03.2025' }), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
    expect(results[0].ruleId).toBe('deadline');
    expect(results[0].legalRef).toContain('§556');
  });

  it('uses the Nachzahlung as the saving potential', () => {
    const results = deadlineCheck(
      makeInput({ receivedDate: '15.03.2025', nachzahlungEur: 420 }),
      BENCHMARKS
    );
    expect(results[0].savingPotentialEur).toBe(420);
  });
});
