import { describe, expect, it } from 'vitest';
import { addMonths, einwendungsfrist, isEinwendungsfristAbgelaufen } from '../dates';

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

describe('einwendungsfrist', () => {
  it('endet zwölf Monate nach Zugang', () => {
    const frist = einwendungsfrist('15.01.2026');
    expect(frist?.date).toEqual(d('2027-01-15'));
    expect(frist?.label).toBe('15.01.2027');
  });

  it('erbt die Monatsende-Klemmung', () => {
    expect(einwendungsfrist('29.02.2024')?.label).toBe('28.02.2025');
  });

  it('liefert null ohne Zugangsdatum', () => {
    expect(einwendungsfrist(undefined)).toBeNull();
    expect(einwendungsfrist('')).toBeNull();
  });

  it('liefert null bei unlesbarem Datum', () => {
    expect(einwendungsfrist('31.02.2026')).toBeNull();
    expect(einwendungsfrist('2026-01-15')).toBeNull();
  });
});

describe('isEinwendungsfristAbgelaufen (BEFUND 3)', () => {
  it('ist false, solange die Frist noch läuft', () => {
    const frist = einwendungsfrist('15.01.2026')!; // endet 15.01.2027
    expect(isEinwendungsfristAbgelaufen(frist, d('2027-01-14'))).toBe(false);
  });

  it('zählt den Stichtag selbst noch als innerhalb der Frist ("bis zum")', () => {
    const frist = einwendungsfrist('15.01.2026')!;
    expect(isEinwendungsfristAbgelaufen(frist, d('2027-01-15'))).toBe(false);
  });

  it('ist true ab dem Tag nach dem Stichtag', () => {
    const frist = einwendungsfrist('15.01.2026')!;
    expect(isEinwendungsfristAbgelaufen(frist, d('2027-01-16'))).toBe(true);
  });

  it('ist unabhängig von der Uhrzeit von `now` — nur das Kalenderdatum zählt', () => {
    const frist = einwendungsfrist('15.01.2026')!; // endet 15.01.2027
    const lateOnDeadlineDay = new Date(2027, 0, 15, 23, 59, 59);
    expect(isEinwendungsfristAbgelaufen(frist, lateOnDeadlineDay)).toBe(false);
  });

  it('greift auch weit in der Vergangenheit liegende Fristen ab (Schubladenfund)', () => {
    // Zugang 10.03.2023 -> Frist 10.03.2024, heute weit danach.
    const frist = einwendungsfrist('10.03.2023')!;
    expect(isEinwendungsfristAbgelaufen(frist, d('2026-07-28'))).toBe(true);
  });
});
