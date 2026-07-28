import { describe, it, expect } from 'vitest';
import { looksLikeStatement, STATEMENT_THRESHOLD } from '../looksLikeStatement';

const REAL_STATEMENT = `
Betriebskostenabrechnung für den Abrechnungszeitraum 01.01.2023 bis 31.12.2023
Wohnfläche: 72 m²   Umlageschlüssel: nach Fläche
Grundsteuer .......... 320,00 €
Müllabfuhr ........... 180,00 €
Hausmeister .......... 240,00 €
Heizkosten ........... 810,00 €
Gesamtkosten: 1.550,00 €   Ihr Anteil: 1.550,00 €
Geleistete Vorauszahlungen: 1.200,00 €   Nachzahlung: 350,00 €
`;

const SCANNED_STATEMENT = `
NEBENKOSTENABRECHNUNG 2022
warmwasser kaltwasser abwasser
strassenreinigung winterdienst
gebaeudeversicherung  aufzug
ihr anteil  vorauszahlung  guthaben
`;

const PHONE_BILL = `
Ihre Rechnung für Mobilfunk im Monat März
Grundgebühr Tarif Premium 39,99 €
Verbrauchte Datenmenge: 12 GB
Rechnungsbetrag inkl. USt: 47,58 €
Vielen Dank für Ihr Vertrauen.
`;

const LOREM = 'Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod tempor invidunt.';

describe('looksLikeStatement', () => {
  it('accepts a typical Betriebskostenabrechnung', () => {
    const r = looksLikeStatement(REAL_STATEMENT);
    expect(r.plausible).toBe(true);
    expect(r.score).toBeGreaterThanOrEqual(STATEMENT_THRESHOLD);
  });

  it('accepts noisy OCR text of a real statement', () => {
    expect(looksLikeStatement(SCANNED_STATEMENT).plausible).toBe(true);
  });

  it('rejects a phone bill (no utility-statement markers)', () => {
    const r = looksLikeStatement(PHONE_BILL);
    expect(r.plausible).toBe(false);
  });

  it('rejects lorem ipsum / random text', () => {
    expect(looksLikeStatement(LOREM).plausible).toBe(false);
  });

  it('rejects empty or too-short input without throwing', () => {
    expect(looksLikeStatement('').plausible).toBe(false);
    expect(looksLikeStatement('Nebenkosten').plausible).toBe(false); // below min length
  });

  it('reports the markers it matched (for telemetry)', () => {
    const r = looksLikeStatement(REAL_STATEMENT);
    expect(r.matched.length).toBeGreaterThan(0);
  });
});
