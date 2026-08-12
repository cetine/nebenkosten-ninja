import { describe, it, expect } from 'vitest';
import { reportKey } from '../reportKey';
import type { UserInput } from '../../engine/types';

function makeInput(overrides: Partial<UserInput> = {}): UserInput {
  return {
    positions: [
      { id: 'heizkosten', category: 'Heizkosten', amount: 800 },
      { id: 'wasser', category: 'Wasser', amount: 240 },
    ],
    apartmentSizeSqm: 72,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
    ...overrides,
  };
}

describe('reportKey', () => {
  it('is deterministic: same bill → same key', () => {
    expect(reportKey(makeInput())).toBe(reportKey(makeInput()));
  });

  it('is order-independent across positions', () => {
    const a = makeInput({
      positions: [
        { id: 'heizkosten', category: 'Heizkosten', amount: 800 },
        { id: 'wasser', category: 'Wasser', amount: 240 },
      ],
    });
    const b = makeInput({
      positions: [
        { id: 'wasser', category: 'Wasser', amount: 240 },
        { id: 'heizkosten', category: 'Heizkosten', amount: 800 },
      ],
    });
    expect(reportKey(a)).toBe(reportKey(b));
  });

  it('changes when an amount changes (a different bill)', () => {
    const original = reportKey(makeInput());
    const edited = reportKey(makeInput({
      positions: [
        { id: 'heizkosten', category: 'Heizkosten', amount: 900 },
        { id: 'wasser', category: 'Wasser', amount: 240 },
      ],
    }));
    expect(edited).not.toBe(original);
  });

  it('changes when core metadata changes', () => {
    const base = reportKey(makeInput());
    expect(reportKey(makeInput({ apartmentSizeSqm: 73 }))).not.toBe(base);
    expect(reportKey(makeInput({ persons: 3 }))).not.toBe(base);
    expect(reportKey(makeInput({ billingPeriodEnd: '30.11.2024' }))).not.toBe(base);
    expect(reportKey(makeInput({ nachzahlungEur: 150 }))).not.toBe(base);
  });

  it('ignores billingPeriodMonths (derived, not part of identity)', () => {
    expect(reportKey(makeInput({ billingPeriodMonths: 11 }))).toBe(reportKey(makeInput()));
  });

  it('ignores receivedDate: same bill with and without a Zugangsdatum has the same key', () => {
    const withoutDate = reportKey(makeInput());
    const withDate = reportKey(makeInput({ receivedDate: '15.06.2023' }));
    const withOtherDate = reportKey(makeInput({ receivedDate: '01.01.2024' }));
    expect(withDate).toBe(withoutDate);
    expect(withOtherDate).toBe(withoutDate);
  });

  it('produces a compact string key', () => {
    expect(typeof reportKey(makeInput())).toBe('string');
    expect(reportKey(makeInput()).length).toBeGreaterThan(0);
  });
});

