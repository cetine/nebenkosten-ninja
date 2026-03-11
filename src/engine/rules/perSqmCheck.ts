import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { findBenchmark } from '../benchmarks';
import { de } from '../../i18n/de';

export function perSqmCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const results: CheckResult[] = [];

  for (const pos of input.positions) {
    const benchmark = findBenchmark(pos.category);
    if (!benchmark) continue;

    const annualizedAmount = input.billingPeriodMonths < 12
      ? pos.amount * 12 / input.billingPeriodMonths
      : pos.amount;

    const perSqm = annualizedAmount / input.apartmentSizeSqm;
    const ratio = perSqm / benchmark.avgPerSqm;
    const percent = Math.round((ratio - 1) * 100);

    let status: 'ok' | 'warning' | 'alert';
    let message: string;

    if (ratio > benchmark.alertThreshold) {
      status = 'alert';
      message = de.rules.aboveAverage
        .replace('{category}', pos.category)
        .replace('{percent}', String(percent));
    } else if (ratio > benchmark.warningThreshold) {
      status = 'warning';
      message = de.rules.aboveAverage
        .replace('{category}', pos.category)
        .replace('{percent}', String(percent));
    } else {
      status = 'ok';
      message = de.rules.withinRange.replace('{category}', pos.category);
    }

    results.push({
      category: pos.category,
      status,
      message,
      details: status !== 'ok'
        ? de.rules.aboveAverageDetails
            .replace('{avg}', benchmark.avgPerSqm.toFixed(2))
            .replace('{actual}', perSqm.toFixed(2))
        : undefined,
      legalRef: benchmark.legalRef,
      actualPerSqm: perSqm,
      annualizedPerSqm: input.billingPeriodMonths < 12 ? perSqm : undefined,
      benchmarkPerSqm: benchmark.avgPerSqm,
    });
  }

  return results;
}
