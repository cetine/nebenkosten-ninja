import { NON_ALLOCATABLE_KEYWORDS } from '../engine/benchmarks';

export type ExtractedPosition = {
  category: string;
  customLabel?: string;
  amount: number;
};

export type ExtractedStatement = {
  positions: ExtractedPosition[];
  sizeSqm?: number;
  periodStart?: string;
  periodEnd?: string;
  nachzahlungEur?: number;
  receivedDate?: string;
  /** Raw statement text, kept for the optional paid AI re-extraction */
  rawText?: string;
};

/** Keyword → benchmark category, checked in order (more specific first) */
const CATEGORY_KEYWORDS: Array<{ category: string; keywords: string[] }> = [
  { category: 'Grundsteuer', keywords: ['grundsteuer'] },
  { category: 'Warmwasser', keywords: ['warmwasser'] },
  { category: 'Heizkosten', keywords: ['heizung', 'heizkosten', 'brennstoff', 'fernwärme', 'fernwarme'] },
  { category: 'Wasser/Abwasser', keywords: ['abwasser', 'entwässerung', 'entwasserung', 'kanal', 'wasserversorgung', 'kaltwasser', 'wassergeld', 'wasser'] },
  { category: 'Straßenreinigung', keywords: ['straßenreinigung', 'strassenreinigung', 'winterdienst', 'schneeräum', 'schneeraum'] },
  { category: 'Gebäudereinigung', keywords: ['gebäudereinigung', 'gebaudereinigung', 'hausreinigung', 'treppenhausreinigung', 'ungeziefer', 'reinigung'] },
  { category: 'Müllabfuhr', keywords: ['müll', 'muell', 'abfall'] },
  { category: 'Gartenpflege', keywords: ['garten', 'grünanlage', 'grunanlage', 'außenanlage', 'aussenanlage'] },
  { category: 'Aufzug', keywords: ['aufzug', 'fahrstuhl', 'lift'] },
  { category: 'Beleuchtung (Allgemeinflächen)', keywords: ['beleuchtung', 'allgemeinstrom', 'hausstrom'] },
  { category: 'Schornsteinfeger', keywords: ['schornstein', 'kaminkehrer'] },
  { category: 'Versicherungen', keywords: ['versicherung'] },
  { category: 'Hausmeister', keywords: ['hausmeister', 'hauswart'] },
  { category: 'Gemeinschaftsantenne/Kabel', keywords: ['kabelanschluss', 'kabelfernsehen', 'kabel', 'antenne', 'breitband'] },
  { category: 'Sonstige Betriebskosten', keywords: ['sonstige'] },
];

export const SKIP_KEYWORDS = ['summe', 'gesamtkosten', 'zwischensumme', 'vorauszahlung', 'guthaben', 'gesamtbetrag', 'mietanteil', 'ihr anteil gesamt'];

/** German amounts: 1.234,56 / 1234,56 / 1234.56 */
const AMOUNT_RE = /(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2}|\d+\.\d{2})(?!\d)/g;

export function parseGermanAmount(raw: string): number {
  if (raw.includes(',')) {
    return parseFloat(raw.replace(/\./g, '').replace(',', '.'));
  }
  return parseFloat(raw);
}

function amountsInLine(line: string): number[] {
  const matches = line.match(AMOUNT_RE) ?? [];
  return matches.map(parseGermanAmount).filter(n => !Number.isNaN(n));
}

export function matchCategory(lower: string): string | undefined {
  return CATEGORY_KEYWORDS.find(({ keywords }) => keywords.some(kw => lower.includes(kw)))?.category;
}

function labelBeforeAmount(line: string): string {
  const idx = line.search(AMOUNT_RE);
  const label = idx > 0 ? line.slice(0, idx) : line;
  return label.replace(/[:\s.-]+$/, '').trim();
}

function detectSqm(text: string): number | undefined {
  const m = text.match(/(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:m²|m2|qm)/i);
  if (!m) return undefined;
  const val = parseFloat(m[1].replace(',', '.'));
  return val > 0 && val <= 1000 ? val : undefined;
}

function detectPeriod(text: string): { start?: string; end?: string } {
  const m = text.match(/(\d{2}\.\d{2}\.\d{4})\s*(?:-|–|bis)\s*(\d{2}\.\d{2}\.\d{4})/);
  return m ? { start: m[1], end: m[2] } : {};
}

function detectNachzahlung(lines: string[]): number | undefined {
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.includes('nachzahlung') || lower.includes('nachforderung')) {
      const amounts = amountsInLine(line);
      if (amounts.length > 0) return amounts[amounts.length - 1];
    }
  }
  return undefined;
}

/**
 * Heuristic extraction of cost positions from German Nebenkostenabrechnung text.
 * Tables usually end each row with the tenant's share, we take the LAST amount per line.
 */
export function parseStatementText(text: string): ExtractedStatement {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const byCategory = new Map<string, number>();
  const customs: ExtractedPosition[] = [];

  for (const line of lines) {
    const lower = line.toLowerCase();
    const amounts = amountsInLine(line);
    if (amounts.length === 0) continue;
    if (SKIP_KEYWORDS.some(kw => lower.includes(kw))) continue;

    const amount = amounts[amounts.length - 1];
    if (amount <= 0 || amount > 100000) continue;

    const isNonAllocatable = NON_ALLOCATABLE_KEYWORDS.some(kw => lower.includes(kw));
    if (isNonAllocatable) {
      customs.push({ category: '_custom', customLabel: labelBeforeAmount(line), amount });
      continue;
    }

    const category = matchCategory(lower);
    if (category) {
      byCategory.set(category, (byCategory.get(category) ?? 0) + amount);
    }
  }

  const positions: ExtractedPosition[] = [
    ...Array.from(byCategory.entries()).map(([category, amount]) => ({
      category,
      amount: Math.round(amount * 100) / 100,
    })),
    ...customs,
  ];

  const { start, end } = detectPeriod(text);

  return {
    positions,
    sizeSqm: detectSqm(text),
    periodStart: start,
    periodEnd: end,
    nachzahlungEur: detectNachzahlung(lines),
  };
}
