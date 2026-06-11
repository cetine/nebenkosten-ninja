import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { de } from '../../i18n/de';

const COMMON_CATEGORIES = ['Heizkosten', 'Wasser/Abwasser', 'Grundsteuer'];

export function missingCategoriesCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const present = new Set(input.positions.map(p => p.category));

  return COMMON_CATEGORIES
    .filter(cat => !present.has(cat))
    .map(cat => ({
      ruleId: 'missing_category',
      category: cat,
      status: 'warning' as const,
      message: de.rules.missingCategory.replace('{category}', cat),
      details: de.rules.missingCategoryDetails,
    }));
}
