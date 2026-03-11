import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { NON_ALLOCATABLE_KEYWORDS, findBenchmark } from '../benchmarks';
import { de } from '../../i18n/de';

export function nonAllocatableCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const results: CheckResult[] = [];

  for (const pos of input.positions) {
    // Skip standard BetrKV categories
    if (findBenchmark(pos.category)) continue;

    const label = (pos.customLabel ?? pos.category).toLowerCase();
    const isNonAllocatable = NON_ALLOCATABLE_KEYWORDS.some(kw => label.includes(kw));

    if (isNonAllocatable) {
      results.push({
        category: pos.customLabel ?? pos.category,
        status: 'alert',
        message: de.rules.nonAllocatable.replace('{label}', pos.customLabel ?? pos.category),
        details: de.rules.nonAllocatableDetails,
        legalRef: 'BetrKV \u00A72',
      });
    }
  }

  return results;
}
