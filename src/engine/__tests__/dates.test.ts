import { describe, expect, it } from 'vitest';
import { addMonths, parseDate } from '../dates';

const d = (iso: string) => {
  const [y, m, day] = iso.split('-').map(Number);
  return new Date(y, m - 1, day);
};

describe('addMonths', () => {
  it('addiert im Normalfall glatt', () => {
    expect(addMonths(d('2025-01-15'), 12)).toEqual(d('2026-01-15'));
  });

  it('klemmt den 29. Februar auf den 28., statt in den März zu rollen', () => {
    expect(addMonths(d('2024-02-29'), 12)).toEqual(d('2025-02-28'));
  });

  it('klemmt den 31. auf das Monatsende des Zielmonats', () => {
    expect(addMonths(d('2025-01-31'), 1)).toEqual(d('2025-02-28'));
    expect(addMonths(d('2025-03-31'), 1)).toEqual(d('2025-04-30'));
  });

  it('behält den 29. Februar, wenn das Zieljahr ein Schaltjahr ist', () => {
    expect(addMonths(d('2024-02-29'), 48)).toEqual(d('2028-02-29'));
  });

  it('verändert das übergebene Datum nicht', () => {
    const original = d('2025-01-31');
    addMonths(original, 1);
    expect(original).toEqual(d('2025-01-31'));
  });
});
