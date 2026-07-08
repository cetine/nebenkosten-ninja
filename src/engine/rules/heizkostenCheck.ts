import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { de } from '../../i18n/de';

const HEATING_CATEGORIES = ['Heizkosten', 'Warmwasser'];
const MIN_SHARE = 50;
const MAX_SHARE = 70;
const KUERZUNG_RATE = 0.15;

/**
 * HeizkostenV §7/§8: 50–70 % of heating/hot-water costs must be billed by
 * consumption. Outside the corridor the tenant generally has a 15 % reduction
 * right (§12 HeizkostenV). Warning (not alert) because exceptions exist
 * (e.g. two-apartment buildings with resident landlord, certain low-energy buildings).
 */
export function heizkostenCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const share = input.heatingConsumptionSharePercent;
  if (share === undefined) return [];

  const heatingAmount = input.positions
    .filter(p => HEATING_CATEGORIES.includes(p.category))
    .reduce((sum, p) => sum + p.amount, 0);
  if (heatingAmount <= 0) return [];

  if (share >= MIN_SHARE && share <= MAX_SHARE) return [];

  return [{
    ruleId: 'heizkostenShare',
    category: '_heizverteilung',
    status: 'warning',
    message: de.rules.heizkostenShare.replace('{share}', String(share)),
    details: de.rules.heizkostenShareDetails,
    legalRef: 'HeizkostenV §7, §12',
    savingPotentialEur: Math.round(heatingAmount * KUERZUNG_RATE),
  }];
}
