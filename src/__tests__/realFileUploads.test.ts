/**
 * End-to-end file-format tests against REAL files, not hand-written row arrays.
 *
 * Why this exists: every other spreadsheet/PDF test starts *behind* the reader —
 * `parseSpreadsheet.test.ts` feeds `rowsToStatement` arrays it built itself, and
 * `parseStatementText.test.ts` feeds text that was never inside a PDF. So the two
 * steps a real upload actually begins with — read-excel-file turning an .xlsx
 * binary into rows, and pdfjs turning a PDF into a text layer — were covered by
 * nothing. This closes that gap with checked-in fixtures.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, beforeAll } from 'vitest';
import { parseSpreadsheetFile, isSpreadsheetFile } from '../spreadsheet/parseSpreadsheet';

// read-excel-file's browser build parses the sheet XML with DOMParser, which the
// browser always has and Node does not. Supplying it here keeps the test running
// against the REAL library and the REAL binary — the alternative (mocking the
// reader) would test nothing that a user's upload actually goes through.
beforeAll(async () => {
  if (typeof globalThis.DOMParser === 'undefined') {
    const { DOMParser } = await import('@xmldom/xmldom');
    (globalThis as { DOMParser?: unknown }).DOMParser = DOMParser;
  }
});

const FIXTURES = join(import.meta.dirname, '..', '__fixtures__');

function fileFrom(name: string, type: string): File {
  const bytes = readFileSync(join(FIXTURES, name));
  return new File([new Uint8Array(bytes)], name, { type });
}

const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

describe('echte .xlsx-Datei', () => {
  const file = () => fileFrom('abrechnung.xlsx', XLSX_MIME);

  it('wird als Tabelle erkannt', () => {
    expect(isSpreadsheetFile(file())).toBe(true);
  });

  it('liest die Positionen aus der Binärdatei, nicht aus vorbereiteten Zeilen', async () => {
    const statement = await parseSpreadsheetFile(file());
    const byCategory = Object.fromEntries(
      statement.positions.map((p) => [p.customLabel ?? p.category, p.amount])
    );

    expect(statement.positions.length).toBeGreaterThanOrEqual(5);
    expect(byCategory['Grundsteuer']).toBeCloseTo(198.4, 2);
    expect(byCategory['Heizkosten']).toBeCloseTo(987.6, 2);
  });

  it('erkennt den Kabelanschluss als eigene Kategorie — sonst greift die TKG-Regel nicht', async () => {
    const statement = await parseSpreadsheetFile(file());
    const kabel = statement.positions.find(
      (p) => p.category === 'Gemeinschaftsantenne/Kabel'
        || (p.customLabel ?? '').toLowerCase().includes('kabel')
    );
    expect(kabel).toBeDefined();
    expect(kabel?.amount).toBeCloseTo(144, 2);
  });

  it('behält nicht umlagefähige Posten mit ihrer Original-Bezeichnung', async () => {
    const statement = await parseSpreadsheetFile(file());
    const verwaltung = statement.positions.find(
      (p) => (p.customLabel ?? p.category).toLowerCase().includes('verwaltung')
    );
    expect(verwaltung).toBeDefined();
    expect(verwaltung?.amount).toBeCloseTo(210, 2);
  });

  it('überspringt die Summenzeile', async () => {
    const statement = await parseSpreadsheetFile(file());
    const summe = statement.positions.find(
      (p) => (p.customLabel ?? p.category).toLowerCase().includes('gesamtkosten')
    );
    expect(summe).toBeUndefined();
  });

  it('wertet die Wohnflächen-Zeile nicht zusätzlich als Kostenposition', async () => {
    // Im Browser-Durchlauf tauchte "Wohnfläche 68" als Phantom-Position über
    // 68 EUR auf und verschob die angezeigte Abweichung vom Durchschnitt
    // von 46 % auf 51 % — für dieselbe Abrechnung.
    const statement = await parseSpreadsheetFile(file());
    const phantom = statement.positions.find(
      (p) => (p.customLabel ?? p.category).toLowerCase().includes('wohnfl')
    );
    expect(phantom).toBeUndefined();
    expect(statement.positions.some((p) => p.amount === 68)).toBe(false);
  });

  it('liest die Wohnfläche aus dem Blatt', async () => {
    const statement = await parseSpreadsheetFile(file());
    expect(statement.sizeSqm).toBeCloseTo(68, 1);
  });
});
