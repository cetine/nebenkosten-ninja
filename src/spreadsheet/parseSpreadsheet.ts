import {
  matchCategory, SKIP_KEYWORDS, parseStatementText,
  type ExtractedStatement, type ExtractedPosition,
} from '../pdf/parseStatementText';
import { NON_ALLOCATABLE_KEYWORDS } from '../engine/benchmarks';

/** A spreadsheet cell: strings from CSV, typed values from .xlsx (read-excel-file). */
export type Cell = string | number | boolean | Date | null | undefined;

const MAX_ROWS = 1000;

/** Rows that describe the flat itself, not a cost. Used twice: to read the size
 *  from such a row, and to keep that same row out of the cost positions — a
 *  "Wohnfläche | 68" line otherwise becomes a phantom 68 EUR position that
 *  silently inflates the per-m² comparison shown to the user. */
const SIZE_LABEL = /(wohn|nutz)fl(ä|ae)che|^fl(ä|ae)che$|^qm$|^m2$|^gr(ö|oe)(ss|ß)e$/i;

/** Header labels that identify the description and the amount columns. */
const LABEL_HEADERS = ['bezeichnung', 'position', 'kostenart', 'kostenposition', 'beschreibung', 'kostenstelle', 'art'];
const AMOUNT_HEADERS = ['betrag', 'summe', 'kosten', 'anteil', 'gesamt', '€', 'eur'];

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

function pickDelimiter(line: string): string {
  const semi = (line.match(/;/g) ?? []).length;
  const tab = (line.match(/\t/g) ?? []).length;
  const comma = (line.match(/,/g) ?? []).length;
  // German spreadsheets export ';' precisely so ',' can stay the decimal mark.
  if (semi >= tab && semi >= comma && semi > 0) return ';';
  if (tab >= comma && tab > 0) return '\t';
  return ',';
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; } else { inQuotes = false; }
      } else { cur += ch; }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(cur); cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells.map(c => c.trim());
}

/** Parse a CSV string into rows of cells; auto-detects ';', tab or ',' delimiter. */
export function parseCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = clean.split('\n').filter(l => l.trim().length > 0);
  if (lines.length === 0) return [];
  const delimiter = pickDelimiter(lines[0]);
  return lines.slice(0, MAX_ROWS).map(l => splitCsvLine(l, delimiter));
}

// ---------------------------------------------------------------------------
// Rows → statement
// ---------------------------------------------------------------------------

function cellText(c: Cell): string {
  if (c === null || c === undefined) return '';
  return String(c).trim();
}

/** Reads a monetary value from a cell: numbers pass through, strings are parsed
 *  tolerantly for German (1.234,56 / 1234,56) and Anglo (1,234.56 / 420.00). */
function cellAmount(c: Cell): number | undefined {
  if (typeof c === 'number') return Number.isFinite(c) ? c : undefined;
  const raw = cellText(c);
  const m = raw.match(/-?\d[\d.,]*/);
  if (!m) return undefined;
  const tok = m[0];
  const hasComma = tok.includes(',');
  const hasDot = tok.includes('.');
  let normalized: string;
  if (hasComma && hasDot) {
    // Last separator is the decimal mark; the other groups thousands.
    normalized = tok.lastIndexOf(',') > tok.lastIndexOf('.')
      ? tok.replace(/\./g, '').replace(',', '.') // 1.234,56
      : tok.replace(/,/g, '');                    // 1,234.56
  } else if (hasComma) {
    normalized = tok.replace(',', '.'); // 1234,56
  } else if (hasDot) {
    const parts = tok.split('.');
    // A single dot with exactly 3 trailing digits (or several dot-groups) is a
    // thousands separator, not a decimal: 1.234 / 1.234.567 → 1234 / 1234567.
    normalized = (parts.length > 2 || (parts.length === 2 && parts[1].length === 3))
      ? tok.replace(/\./g, '')
      : tok;
  } else {
    normalized = tok;
  }
  const n = parseFloat(normalized);
  return Number.isNaN(n) ? undefined : n;
}

function mostNumericColumn(rows: Cell[][]): number {
  const width = Math.max(0, ...rows.map(r => r.length));
  let best = 0;
  let bestCount = -1;
  for (let col = 0; col < width; col++) {
    const count = rows.reduce((n, r) => n + (cellAmount(r[col]) !== undefined ? 1 : 0), 0);
    if (count > bestCount) { bestCount = count; best = col; }
  }
  return best;
}

function detectColumns(rows: Cell[][]): { labelCol: number; amountCol: number; dataStart: number } {
  for (let i = 0; i < Math.min(rows.length, 5); i++) {
    const cells = rows[i].map(c => cellText(c).toLowerCase());
    const labelCol = cells.findIndex(c => LABEL_HEADERS.some(h => c.includes(h)));
    const amountCol = cells.findIndex((c, idx) => idx !== labelCol && AMOUNT_HEADERS.some(h => c.includes(h)));
    if (labelCol >= 0 && amountCol >= 0) {
      return { labelCol, amountCol, dataStart: i + 1 };
    }
  }
  // No header row recognised: amount = the most numeric column, label = a text column.
  const amountCol = mostNumericColumn(rows);
  const labelCol = amountCol === 0 ? 1 : 0;
  return { labelCol, amountCol, dataStart: 0 };
}

/**
 * Turns spreadsheet rows (a description column + an amount column) into an
 * ExtractedStatement, reusing the PDF parser's category mapping and skip rules.
 * Unlike PDF text, a user-provided sheet is trusted: rows that don't map to a
 * known category are kept as custom positions rather than dropped.
 */
export function rowsToStatement(rows: Cell[][]): ExtractedStatement {
  const usable = rows.filter(r => Array.isArray(r) && r.length > 0).slice(0, MAX_ROWS);
  const { labelCol, amountCol, dataStart } = detectColumns(usable);

  const byCategory = new Map<string, number>();
  const customs: ExtractedPosition[] = [];

  for (let i = dataStart; i < usable.length; i++) {
    const row = usable[i];
    const label = cellText(row[labelCol]);
    const amount = cellAmount(row[amountCol]);
    if (!label || amount === undefined || amount <= 0 || amount > 100000) continue;

    const lower = label.toLowerCase();
    if (SKIP_KEYWORDS.some(kw => lower.includes(kw))) continue;
    // Not a cost: this row states the flat's size (see SIZE_LABEL).
    if (SIZE_LABEL.test(label.trim())) continue;

    if (NON_ALLOCATABLE_KEYWORDS.some(kw => lower.includes(kw))) {
      customs.push({ category: '_custom', customLabel: label, amount });
      continue;
    }
    const category = matchCategory(lower);
    if (category) {
      byCategory.set(category, (byCategory.get(category) ?? 0) + amount);
    } else {
      customs.push({ category: '_custom', customLabel: label, amount });
    }
  }

  const positions: ExtractedPosition[] = [
    ...Array.from(byCategory, ([category, amount]) => ({ category, amount: Math.round(amount * 100) / 100 })),
    ...customs,
  ];

  // Reuse the text parser purely for metadata detection (Wohnfläche, Zeitraum,
  // Nachzahlung), scanning a flattened text view of the sheet. Note it only
  // finds a size when a unit follows the number ("68,0 m²") — see
  // sizeFromLabelledRow below for why that is not enough here.
  const blob = usable.map(r => r.map(cellText).join(' ')).join('\n');
  const meta = parseStatementText(blob);

  return {
    positions,
    sizeSqm: meta.sizeSqm ?? sizeFromLabelledRow(usable),
    periodStart: meta.periodStart,
    periodEnd: meta.periodEnd,
    nachzahlungEur: meta.nachzahlungEur,
  };
}

// ---------------------------------------------------------------------------
// File entry point
// ---------------------------------------------------------------------------

/** True for the file extensions this parser handles. */
export function isSpreadsheetFile(file: File): boolean {
  return /\.(xlsx|xls|csv)$/i.test(file.name)
    || file.type === 'text/csv'
    || file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    || file.type === 'application/vnd.ms-excel';
}

/** Reads an .xlsx/.xls/.csv File into an ExtractedStatement (xlsx parser is lazy-loaded). */
export async function parseSpreadsheetFile(file: File): Promise<ExtractedStatement> {
  if (/\.csv$/i.test(file.name) || file.type === 'text/csv') {
    return rowsToStatement(parseCsv(await file.text()));
  }
  const { default: readXlsxFile } = await import('read-excel-file');
  const rows = await readXlsxFile(file);
  return rowsToStatement(rows as unknown as Cell[][]);
}

/**
 * Finds the flat size from a labelled row like `["Wohnfläche", 68]`.
 *
 * The shared text parser (`detectSqm`) only matches a number that is followed by
 * a unit — "68,0 m²" — which is how a PDF prints it. Spreadsheets routinely put
 * the label in one cell and a bare number in the next, with the unit either in a
 * separate column or missing entirely, so that parser finds nothing and the
 * Prüfbogen comes back without the one field every per-m²-benchmark depends on.
 * Accepts the ASCII spellings too ("Wohnflaeche"), which exports produce often.
 */
function sizeFromLabelledRow(rows: Cell[][]): number | undefined {
  for (const row of rows) {
    const labelIndex = row.findIndex(c => SIZE_LABEL.test(cellText(c).trim()));
    if (labelIndex === -1) continue;
    for (const cell of row.slice(labelIndex + 1)) {
      const value = cellAmount(cell);
      // Plausible living space: rules out year columns, unit prices and IDs.
      if (value !== undefined && value >= 5 && value <= 2000) return value;
    }
  }
  return undefined;
}
