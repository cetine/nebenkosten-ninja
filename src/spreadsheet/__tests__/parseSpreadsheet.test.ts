import { describe, it, expect } from 'vitest';
import { parseCsv, rowsToStatement, isSpreadsheetFile, type Cell } from '../parseSpreadsheet';

describe('parseCsv', () => {
  it('parses a German semicolon CSV with comma decimals', () => {
    const csv = 'Bezeichnung;Betrag\nGrundsteuer;320,00\nMüllabfuhr;180,50';
    const rows = parseCsv(csv);
    expect(rows).toEqual([
      ['Bezeichnung', 'Betrag'],
      ['Grundsteuer', '320,00'],
      ['Müllabfuhr', '180,50'],
    ]);
  });

  it('parses a comma CSV and respects quoted cells', () => {
    const csv = 'Position,Betrag\n"Reinigung, Treppenhaus",120.00';
    const rows = parseCsv(csv);
    expect(rows[1]).toEqual(['Reinigung, Treppenhaus', '120.00']);
  });

  it('strips a UTF-8 BOM and blank lines', () => {
    const csv = '﻿Bezeichnung;Betrag\n\nGrundsteuer;320,00\n';
    expect(parseCsv(csv)).toHaveLength(2);
  });
});

describe('rowsToStatement', () => {
  it('maps labelled columns to categories and sums duplicates', () => {
    const rows: Cell[][] = [
      ['Bezeichnung', 'Betrag'],
      ['Grundsteuer', '320,00'],
      ['Heizung', '500,00'],
      ['Heizkosten', '310,00'], // same category → summed
    ];
    const st = rowsToStatement(rows);
    const heiz = st.positions.find(p => p.category === 'Heizkosten');
    expect(heiz?.amount).toBe(810);
    expect(st.positions.find(p => p.category === 'Grundsteuer')?.amount).toBe(320);
  });

  it('handles typed numeric cells from xlsx (numbers, not strings)', () => {
    const rows: Cell[][] = [
      ['Kostenart', 'Kosten'],
      ['Müllabfuhr', 180.5],
      ['Hausmeister', 240],
    ];
    const st = rowsToStatement(rows);
    expect(st.positions.find(p => p.category === 'Müllabfuhr')?.amount).toBe(180.5);
    expect(st.positions.find(p => p.category === 'Hausmeister')?.amount).toBe(240);
  });

  it('keeps unknown rows as custom positions (a curated sheet is trusted)', () => {
    const rows: Cell[][] = [
      ['Position', 'Betrag'],
      ['Concierge-Service', '99,00'],
    ];
    const st = rowsToStatement(rows);
    const custom = st.positions.find(p => p.category === '_custom');
    expect(custom?.customLabel).toBe('Concierge-Service');
    expect(custom?.amount).toBe(99);
  });

  it('skips summary rows (Vorauszahlung, Summe, Gesamtkosten)', () => {
    const rows: Cell[][] = [
      ['Bezeichnung', 'Betrag'],
      ['Grundsteuer', '320,00'],
      ['Zwischensumme', '320,00'],
      ['Vorauszahlung', '1.200,00'],
      ['Gesamtkosten', '320,00'],
    ];
    const st = rowsToStatement(rows);
    expect(st.positions).toHaveLength(1);
    expect(st.positions[0].category).toBe('Grundsteuer');
  });

  it('parses German thousands separators without a decimal (1.234 → 1234)', () => {
    const rows: Cell[][] = [
      ['Bezeichnung', 'Betrag'],
      ['Heizkosten', '1.234'],
    ];
    expect(rowsToStatement(rows).positions[0].amount).toBe(1234);
  });

  it('detects Wohnfläche and Zeitraum from anywhere in the sheet', () => {
    const rows: Cell[][] = [
      ['Abrechnungszeitraum', '01.01.2023 - 31.12.2023'],
      ['Wohnfläche', '72 m²'],
      ['Bezeichnung', 'Betrag'],
      ['Grundsteuer', '320,00'],
    ];
    const st = rowsToStatement(rows);
    expect(st.sizeSqm).toBe(72);
    expect(st.periodStart).toBe('01.01.2023');
    expect(st.periodEnd).toBe('31.12.2023');
  });

  it('falls back to the most-numeric column when there is no header', () => {
    const rows: Cell[][] = [
      ['Grundsteuer', '320,00'],
      ['Müllabfuhr', '180,00'],
    ];
    const st = rowsToStatement(rows);
    expect(st.positions).toHaveLength(2);
  });
});

describe('isSpreadsheetFile', () => {
  it('recognises xlsx/xls/csv by name', () => {
    const f = (name: string, type = '') => ({ name, type }) as File;
    expect(isSpreadsheetFile(f('abrechnung.xlsx'))).toBe(true);
    expect(isSpreadsheetFile(f('daten.CSV'))).toBe(true);
    expect(isSpreadsheetFile(f('alt.xls'))).toBe(true);
    expect(isSpreadsheetFile(f('abrechnung.pdf', 'application/pdf'))).toBe(false);
  });
});
