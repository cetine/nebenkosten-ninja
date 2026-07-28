import { describe, it, expect } from 'vitest';
import { reportKey, legacyReportKey } from '../reportKey';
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

describe('legacyReportKey (BEFUND 2: pre-migration fingerprint)', () => {
  it('differs from the current reportKey even WITHOUT a receivedDate', () => {
    // The old formula always joined nine slots (receivedDate slot included,
    // just empty) — so the join shape itself differs, not only the value.
    const input = makeInput();
    expect(legacyReportKey(input)).not.toBe(reportKey(input));
  });

  it('differs from the current reportKey WITH a receivedDate too', () => {
    const input = makeInput({ receivedDate: '15.06.2023' });
    expect(legacyReportKey(input)).not.toBe(reportKey(input));
  });

  it('is sensitive to receivedDate, unlike the current reportKey', () => {
    const withoutDate = legacyReportKey(makeInput());
    const withDate = legacyReportKey(makeInput({ receivedDate: '15.06.2023' }));
    const withOtherDate = legacyReportKey(makeInput({ receivedDate: '01.01.2024' }));
    expect(withDate).not.toBe(withoutDate);
    expect(withOtherDate).not.toBe(withDate);
  });

  it('is deterministic: same bill (incl. date) → same legacy key', () => {
    const input = makeInput({ receivedDate: '15.06.2023' });
    expect(legacyReportKey(input)).toBe(legacyReportKey(input));
  });

  it('matches an independently computed reference hash (regression pin for the exact historical formula)', () => {
    // Independent reimplementation of cyrb53 (same public-domain algorithm the
    // module itself uses), so this test can't just mirror an accidental
    // refactor of legacyReportKey — it pins the ACTUAL pre-migration formula
    // (commit f129d08's removed `receivedDate ?? ''` slot) against a
    // hand-computed hash of the nine-slot canonical string.
    function referenceCyrb53(str: string, seed = 0): number {
      let h1 = 0xdeadbeef ^ seed;
      let h2 = 0x41c6ce57 ^ seed;
      for (let i = 0; i < str.length; i++) {
        const ch = str.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
      }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      return 4294967296 * (2097151 & h2) + (h1 >>> 0);
    }

    const input = makeInput({ receivedDate: '15.06.2023' });
    const positions = 'heizkosten:Heizkosten::800|wasser:Wasser::240';
    const canonical = [positions, 72, 2, '01.01.2024', '31.12.2024', '15.06.2023', '', '', ''].join('~');
    expect(legacyReportKey(input)).toBe(referenceCyrb53(canonical).toString(36));
  });
});
