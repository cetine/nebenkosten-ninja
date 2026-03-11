import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { TOTAL_AVG_PER_SQM } from '../benchmarks';
import { de } from '../../i18n/de';

const WARNING_THRESHOLD = 1.3;
const ALERT_THRESHOLD = 1.7;

export function totalCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const totalAmount = input.positions.reduce((sum, p) => sum + p.amount, 0);
  const annualized = input.billingPeriodMonths < 12
    ? totalAmount * 12 / input.billingPeriodMonths
    : totalAmount;
  const perSqm = annualized / input.apartmentSizeSqm;
  const ratio = perSqm / TOTAL_AVG_PER_SQM;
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
    category: '_total',
    status,
    message,
    actualPerSqm: perSqm,
    annualizedPerSqm: input.billingPeriodMonths < 12 ? perSqm : undefined,
    benchmarkPerSqm: TOTAL_AVG_PER_SQM,
  }];
}
