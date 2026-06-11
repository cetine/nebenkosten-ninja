import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { de } from '../../i18n/de';

export function sonstigeCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const sonstige = input.positions.find(p => p.category === 'Sonstige Betriebskosten');
  if (!sonstige) return [];

  return [{
    ruleId: 'sonstige',
    category: 'Sonstige Betriebskosten',
    status: 'warning',
    message: de.rules.sonstigeWarning,
    details: de.rules.sonstigeWarningDetails,
    legalRef: 'BetrKV §2 Nr. 17',
    savingPotentialEur: sonstige.amount > 0 ? Math.round(sonstige.amount) : undefined,
  }];
}
