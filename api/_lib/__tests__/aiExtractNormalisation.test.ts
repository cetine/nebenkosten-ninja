import { describe, expect, it } from 'vitest';
import { normalizeReceivedDate } from '../ai';

describe('normalizeReceivedDate', () => {
  it('übernimmt ein gültiges deutsches Datum', () => {
    expect(normalizeReceivedDate('15.01.2026')).toBe('15.01.2026');
  });

  it('verwirft ein unmögliches Datum', () => {
    expect(normalizeReceivedDate('31.02.2026')).toBeUndefined();
  });

  it('verwirft fremde Formate', () => {
    expect(normalizeReceivedDate('2026-01-15')).toBeUndefined();
    expect(normalizeReceivedDate('15/01/2026')).toBeUndefined();
  });

  it('verwirft alles, was kein String ist', () => {
    expect(normalizeReceivedDate(undefined)).toBeUndefined();
    expect(normalizeReceivedDate(42)).toBeUndefined();
    expect(normalizeReceivedDate({ day: 1 })).toBeUndefined();
  });

  it('verwirft unplausible Jahre', () => {
    expect(normalizeReceivedDate('15.01.1899')).toBeUndefined();
    expect(normalizeReceivedDate('15.01.2999')).toBeUndefined();
  });
});
