import { describe, it, expect } from 'vitest';
import { runChecks } from '../runChecks';
import type { UserInput } from '../types';

describe('runChecks', () => {
  it('runs all rules and returns combined results', () => {
    const input: UserInput = {
      positions: [
        { id: '1', category: 'Heizkosten', amount: 80 },
        { id: '2', category: 'Wasser/Abwasser', amount: 30 },
      ],
      apartmentSizeSqm: 80,
      persons: 2,
      billingPeriodStart: '01.01.2024',
      billingPeriodEnd: '31.12.2024',
      billingPeriodMonths: 12,
    };

    const results = runChecks(input);
    // Should have: perSqm results (2), total (1), missing Grundsteuer (1)
    expect(results.length).toBeGreaterThanOrEqual(4);
  });

  it('includes billing period warning for >12 months', () => {
    const input: UserInput = {
      positions: [{ id: '1', category: 'Heizkosten', amount: 100 }],
      apartmentSizeSqm: 80,
      persons: 2,
      billingPeriodStart: '01.01.2024',
      billingPeriodEnd: '31.12.2024',
      billingPeriodMonths: 14,
    };

    const results = runChecks(input);
    const billing = results.find(r => r.category === '_billingPeriod');
    expect(billing).toBeDefined();
    expect(billing!.status).toBe('warning');
  });
});
