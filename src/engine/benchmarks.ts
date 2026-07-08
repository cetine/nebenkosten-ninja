import type { BenchmarkEntry } from './types';

/**
 * DMB Betriebskostenspiegel, Abrechnungsjahr 2024 (veröffentlicht 18.12.2025).
 * Quelle: mieterbund.de / haufe.de — Werte in EUR/m²/Monat.
 * Der Spiegel weist Heizung+Warmwasser kombiniert mit 1,32 €/m² aus; hier
 * proportional auf die beiden Formular-Kategorien aufgeteilt (1,05 + 0,27).
 * Median ≈ 0,85 × Durchschnitt (DMB veröffentlicht keine Mediane).
 */
export const BENCHMARKS: BenchmarkEntry[] = [
  {
    id: 'heizkosten',
    category: 'Heizkosten',
    avgPerSqm: 1.05,
    medianPerSqm: 0.89,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 4a',
    description: 'Kosten des Betriebs der zentralen Heizungsanlage',
  },
  {
    id: 'warmwasser',
    category: 'Warmwasser',
    avgPerSqm: 0.27,
    medianPerSqm: 0.23,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 5a',
    description: 'Kosten der Warmwasserversorgung',
  },
  {
    id: 'wasser_abwasser',
    category: 'Wasser/Abwasser',
    avgPerSqm: 0.29,
    medianPerSqm: 0.25,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 2, 3',
    description: 'Kosten der Wasserversorgung und Entwaesserung',
  },
  {
    id: 'grundsteuer',
    category: 'Grundsteuer',
    avgPerSqm: 0.18,
    medianPerSqm: 0.15,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 1',
    description: 'Laufende oeffentliche Lasten des Grundstuecks',
  },
  {
    id: 'muellabfuhr',
    category: 'Müllabfuhr',
    avgPerSqm: 0.16,
    medianPerSqm: 0.14,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 8',
    description: 'Kosten der Muellbeseitigung',
  },
  {
    id: 'gebaeudereinigung',
    category: 'Gebäudereinigung',
    avgPerSqm: 0.21,
    medianPerSqm: 0.18,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 9',
    description: 'Kosten der Gebäudereinigung und Ungezieferbekaempfung',
  },
  {
    id: 'gartenpflege',
    category: 'Gartenpflege',
    avgPerSqm: 0.15,
    medianPerSqm: 0.13,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 10',
    description: 'Kosten der Gartenpflege',
  },
  {
    id: 'aufzug',
    category: 'Aufzug',
    avgPerSqm: 0.20,
    medianPerSqm: 0.17,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 7',
    description: 'Kosten des Betriebs des Personen- oder Lastenaufzugs',
  },
  {
    id: 'strassenreinigung',
    category: 'Straßenreinigung',
    avgPerSqm: 0.04,
    medianPerSqm: 0.03,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 8',
    description: 'Kosten der Straßenreinigung und des Winterdienstes',
  },
  {
    id: 'beleuchtung',
    category: 'Beleuchtung (Allgemeinflächen)',
    avgPerSqm: 0.06,
    medianPerSqm: 0.05,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 11',
    description: 'Kosten der Beleuchtung gemeinsam genutzter Gebaeudeteile',
  },
  {
    id: 'schornsteinfeger',
    category: 'Schornsteinfeger',
    avgPerSqm: 0.04,
    medianPerSqm: 0.03,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 12',
    description: 'Kosten der Schornsteinreinigung',
  },
  {
    id: 'versicherungen',
    category: 'Versicherungen',
    avgPerSqm: 0.31,
    medianPerSqm: 0.26,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 13',
    description: 'Kosten der Sach- und Haftpflichtversicherung',
  },
  {
    id: 'hausmeister',
    category: 'Hausmeister',
    avgPerSqm: 0.32,
    medianPerSqm: 0.27,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 14',
    description: 'Kosten fuer den Hauswart',
  },
  {
    id: 'kabelanschluss',
    category: 'Gemeinschaftsantenne/Kabel',
    avgPerSqm: 0.07,
    medianPerSqm: 0.06,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 15a,b',
    description: 'Kosten des Betriebs der Gemeinschafts-Antennenanlage oder Kabelanschluss',
  },
  {
    id: 'sonstige',
    category: 'Sonstige Betriebskosten',
    avgPerSqm: 0.07,
    medianPerSqm: 0.06,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV §2 Nr. 17',
    description: 'Sonstige Betriebskosten, die im Mietvertrag vereinbart sind',
  },
];

export const NON_ALLOCATABLE_KEYWORDS = [
  'verwaltungskosten',
  'verwaltung',
  'instandhaltung',
  'instandsetzung',
  'reparatur',
  'reparaturen',
  'mietausfallwagnis',
  'bankgebuehren',
  'bankgebuhren',
  'leerstandskosten',
  'leerstand',
];

/**
 * EUR/m²/month if ALL cost types apply ("zweite Miete", DMB Betriebskostenspiegel
 * Abrechnungsjahr 2024); used only as fallback when no category is recognized.
 */
export const TOTAL_AVG_PER_SQM = 3.68;

export function findBenchmark(category: string): BenchmarkEntry | undefined {
  return BENCHMARKS.find(b => b.category === category);
}
