import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { parseDate, addMonths } from '../dates';
import { de } from '../../i18n/de';

/**
 * §556 Abs. 3 S. 2-3 BGB: the statement must reach the tenant within 12 months
 * after the end of the billing period. A later statement cannot demand a
 * Nachzahlung (back payment) — often the single most valuable finding.
 */
export function deadlineCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  if (!input.receivedDate) return [];

  const periodEnd = parseDate(input.billingPeriodEnd);
  const received = parseDate(input.receivedDate);
  if (!periodEnd || !received) return [];

  const deadline = addMonths(periodEnd, 12);
  if (received <= deadline) return [];

  const monthsLate = Math.max(1, Math.round(
    (received.getTime() - deadline.getTime()) / (30.44 * 24 * 60 * 60 * 1000)
  ));

  return [{
    ruleId: 'deadline',
    category: '_deadline',
    status: 'alert',
    message: de.rules.deadlineExceeded.replace('{months}', String(monthsLate)),
    details: de.rules.deadlineExceededDetails,
    legalRef: 'BGB §556 Abs. 3 S. 3',
    savingPotentialEur: input.nachzahlungEur !== undefined && input.nachzahlungEur > 0
      ? Math.round(input.nachzahlungEur)
      : undefined,
  }];
}
