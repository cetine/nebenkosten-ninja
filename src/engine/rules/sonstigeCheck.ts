import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { de } from '../../i18n/de';

export function sonstigeCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const hasSonstige = input.positions.some(p => p.category === 'Sonstige Betriebskosten');
  if (!hasSonstige) return [];

  return [{
    category: 'Sonstige Betriebskosten',
    status: 'warning',
    message: de.rules.sonstigeWarning,
    details: de.rules.sonstigeWarningDetails,
    legalRef: 'BetrKV \u00A72 Nr. 17',
  }];
}
