import { describe, it, expect } from 'vitest';
import { kabelCheck } from '../rules/kabelCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(start: string, end: string, kabelAmount?: number): UserInput {
  const positions = [{ id: '1', category: 'Heizkosten', amount: 900 }];
  if (kabelAmount !== undefined) {
    positions.push({ id: '2', category: 'Gemeinschaftsantenne/Kabel', amount: kabelAmount });
  }
  return {
    positions,
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: start,
    billingPeriodEnd: end,
    billingPeriodMonths: 12,
  };
}

describe('kabelCheck', () => {
  it('returns nothing without a cable position', () => {
    expect(kabelCheck(makeInput('01.01.2025', '31.12.2025'), BENCHMARKS)).toHaveLength(0);
  });

  it('returns nothing for periods entirely before the 01.07.2024 cutoff', () => {
    expect(kabelCheck(makeInput('01.01.2023', '31.12.2023', 120), BENCHMARKS)).toHaveLength(0);
  });

  it('alerts with the full amount for periods entirely after the cutoff', () => {
    const results = kabelCheck(makeInput('01.01.2025', '31.12.2025', 120), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
    expect(results[0].savingPotentialEur).toBe(120);
  });

  it('warns with a pro-rata amount for periods straddling the cutoff', () => {
    const results = kabelCheck(makeInput('01.01.2024', '31.12.2024', 120), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
    // roughly half the year is after 30.06.2024
    expect(results[0].savingPotentialEur).toBeGreaterThanOrEqual(55);
    expect(results[0].savingPotentialEur).toBeLessThanOrEqual(65);
  });
});
