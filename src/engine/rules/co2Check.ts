import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { parseDate } from '../dates';
import { de } from '../../i18n/de';

const HEATING_CATEGORIES = ['Heizkosten', 'Warmwasser'];
const CO2_LAW_START = new Date(2023, 0, 1);

/**
 * CO2KostAufG (since 01.01.2023): heating statements must split CO₂ costs
 * between landlord and tenant via the 10-step model (landlord share up to 95 %).
 * A missing split is one of the most common formal defects in recent statements.
 */
export function co2Check(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  if (input.co2SplitShown !== 'no') return [];

  const hasHeating = input.positions.some(p => HEATING_CATEGORIES.includes(p.category) && p.amount > 0);
  if (!hasHeating) return [];

  const periodEnd = parseDate(input.billingPeriodEnd);
  if (!periodEnd || periodEnd < CO2_LAW_START) return [];

  return [{
    ruleId: 'co2Split',
    category: '_co2split',
    status: 'warning',
    message: de.rules.co2Missing,
    details: de.rules.co2MissingDetails,
    legalRef: 'CO2KostAufG §§5–8',
  }];
}
