import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { parseDate } from '../dates';
import { de } from '../../i18n/de';

const KABEL_CATEGORY = 'Gemeinschaftsantenne/Kabel';
/** Nebenkostenprivileg ended 30.06.2024 (TKG amendment) */
const CUTOFF = new Date(2024, 6, 1);

/**
 * Since 01.07.2024 cable TV fees can no longer be passed on to tenants via
 * Nebenkosten. Periods fully after the cutoff: full amount contestable.
 * Periods straddling the cutoff: pro-rata share after 30.06.2024.
 */
export function kabelCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const kabel = input.positions.find(p => p.category === KABEL_CATEGORY);
  if (!kabel) return [];

  const start = parseDate(input.billingPeriodStart);
  const end = parseDate(input.billingPeriodEnd);
  if (!start || !end || end < CUTOFF) return [];

  const fullyAfterCutoff = start >= CUTOFF;
  const periodMs = end.getTime() - start.getTime();
  const affectedMs = end.getTime() - Math.max(start.getTime(), CUTOFF.getTime());
  const affectedShare = fullyAfterCutoff ? 1 : Math.min(1, Math.max(0, affectedMs / periodMs));
  const saving = Math.round(kabel.amount * affectedShare);

  return [{
    ruleId: 'kabel',
    category: KABEL_CATEGORY,
    status: fullyAfterCutoff ? 'alert' : 'warning',
    message: de.rules.kabelNotAllocatable,
    details: fullyAfterCutoff
      ? de.rules.kabelNotAllocatableDetails
      : de.rules.kabelProRataDetails.replace('{amount}', String(saving)),
    legalRef: 'TKG-Novelle, Ende Nebenkostenprivileg 30.06.2024',
    savingPotentialEur: saving > 0 ? saving : undefined,
  }];
}
