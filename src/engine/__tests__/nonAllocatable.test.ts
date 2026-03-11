import { describe, it, expect } from 'vitest';
import { nonAllocatableCheck } from '../rules/nonAllocatable';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(category: string, customLabel?: string): UserInput {
  return {
    positions: [{ id: '1', category, customLabel, amount: 100 }],
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
  };
}

describe('nonAllocatableCheck', () => {
  it('returns empty for standard BetrKV categories', () => {
    const results = nonAllocatableCheck(makeInput('Heizkosten'), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('flags Verwaltungskosten as non-allocatable', () => {
    const results = nonAllocatableCheck(makeInput('_custom', 'Verwaltungskosten'), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('flags Instandhaltung (case-insensitive)', () => {
    const results = nonAllocatableCheck(makeInput('_custom', 'instandhaltung'), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('flags Reparaturen', () => {
    const results = nonAllocatableCheck(makeInput('_custom', 'Reparaturen Heizung'), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('does not flag unknown custom labels', () => {
    const results = nonAllocatableCheck(makeInput('_custom', 'Winterdienst extra'), BENCHMARKS);
    expect(results).toHaveLength(0);
  });
});
