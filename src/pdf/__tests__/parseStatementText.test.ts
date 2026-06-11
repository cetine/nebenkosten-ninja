import { describe, it, expect } from 'vitest';
import { parseStatementText, parseGermanAmount } from '../parseStatementText';

const SAMPLE = `
Nebenkostenabrechnung 2024
Abrechnungszeitraum: 01.01.2024 - 31.12.2024
Wohnung: Musterstraße 12, 80 m² Wohnfläche

Kostenart                  Gesamtkosten    Ihr Anteil
Grundsteuer                1.250,00        182,40
Wasserversorgung           890,50          129,87
Heizkosten                 8.420,00        1.228,15
Müllabfuhr                 645,00          94,07
Hausmeister                1.580,00        230,45
Verwaltungskosten          950,00          138,56
Gebäudeversicherung        720,00          105,02

Summe                      14.455,50       2.108,52
Ihre Vorauszahlungen                       1.800,00
Nachzahlung                                308,52
`;

describe('parseGermanAmount', () => {
  it('parses German thousands format', () => {
    expect(parseGermanAmount('1.234,56')).toBe(1234.56);
  });

  it('parses simple comma format', () => {
    expect(parseGermanAmount('94,07')).toBe(94.07);
  });

  it('parses dot-decimal format', () => {
    expect(parseGermanAmount('1234.56')).toBe(1234.56);
  });
});

describe('parseStatementText', () => {
  const result = parseStatementText(SAMPLE);

  it('extracts recognized categories with the tenant share (last amount)', () => {
    const grundsteuer = result.positions.find(p => p.category === 'Grundsteuer');
    expect(grundsteuer?.amount).toBe(182.4);

    const heizung = result.positions.find(p => p.category === 'Heizkosten');
    expect(heizung?.amount).toBe(1228.15);

    const versicherung = result.positions.find(p => p.category === 'Versicherungen');
    expect(versicherung?.amount).toBe(105.02);
  });

  it('flags non-allocatable items as custom positions', () => {
    const custom = result.positions.find(p => p.category === '_custom');
    expect(custom?.customLabel).toBe('Verwaltungskosten');
    expect(custom?.amount).toBe(138.56);
  });

  it('skips total and prepayment lines', () => {
    const amounts = result.positions.map(p => p.amount);
    expect(amounts).not.toContain(2108.52);
    expect(amounts).not.toContain(1800);
  });

  it('detects apartment size', () => {
    expect(result.sizeSqm).toBe(80);
  });

  it('detects the billing period', () => {
    expect(result.periodStart).toBe('01.01.2024');
    expect(result.periodEnd).toBe('31.12.2024');
  });

  it('detects the Nachzahlung', () => {
    expect(result.nachzahlungEur).toBe(308.52);
  });

  it('returns empty positions for unrelated text', () => {
    const empty = parseStatementText('Dies ist ein Brief ohne Kosten.');
    expect(empty.positions).toHaveLength(0);
  });
});
