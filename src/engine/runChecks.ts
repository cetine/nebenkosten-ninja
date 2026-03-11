import type { UserInput, CheckResult } from './types';
import { BENCHMARKS } from './benchmarks';
import { ALL_RULES } from './rules';

export function runChecks(input: UserInput): CheckResult[] {
  return ALL_RULES.flatMap(rule => rule(input, BENCHMARKS));
}
