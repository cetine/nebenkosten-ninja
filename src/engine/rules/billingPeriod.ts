import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { de } from '../../i18n/de';

export function billingPeriodCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  if (input.billingPeriodMonths <= 12) return [];

  return [{
    category: '_billingPeriod',
    status: 'warning',
    message: de.rules.billingPeriodTooLong.replace('{months}', String(input.billingPeriodMonths)),
    details: de.rules.billingPeriodTooLongDetails,
    legalRef: 'BGB \u00A7556 Abs. 3',
  }];
}
