import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { TOTAL_AVG_PER_SQM, findBenchmark } from '../benchmarks';
import { monthlyPerSqm } from './perSqmCheck';
import { de } from '../../i18n/de';

const WARNING_THRESHOLD = 1.3;
const ALERT_THRESHOLD = 1.7;

/**
 * Compares the statement total against the sum of benchmark averages for the
 * categories that are actually present — fairer than a flat national total,
 * which assumes every building has every cost type.
 */
export function totalCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const totalAmount = input.positions.reduce((sum, p) => sum + p.amount, 0);
  const months = Math.max(input.billingPeriodMonths, 1);
  const perSqm = monthlyPerSqm(totalAmount, input.apartmentSizeSqm, months);

  const recognized = input.positions
    .map(p => findBenchmark(p.category))
    .filter((b): b is NonNullable<typeof b> => b !== undefined);
  const expected = recognized.length > 0
    ? recognized.reduce((sum, b) => sum + b.avgPerSqm, 0)
    : TOTAL_AVG_PER_SQM;

  const ratio = perSqm / expected;
  const percent = Math.round((ratio - 1) * 100);

  let status: 'ok' | 'warning' | 'alert';
  let message: string;

  if (ratio > ALERT_THRESHOLD) {
    status = 'alert';
    message = de.rules.totalAboveAverage.replace('{percent}', String(percent));
  } else if (ratio > WARNING_THRESHOLD) {
    status = 'warning';
    message = de.rules.totalAboveAverage.replace('{percent}', String(percent));
  } else {
    status = 'ok';
    message = de.rules.totalWithinRange;
  }

  return [{
    ruleId: 'total',
    category: '_total',
    status,
    message,
    actualPerSqm: perSqm,
    annualizedPerSqm: input.billingPeriodMonths < 12 ? perSqm : undefined,
    benchmarkPerSqm: expected,
  }];
}
