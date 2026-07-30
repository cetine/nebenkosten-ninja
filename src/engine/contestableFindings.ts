import type { CheckResult } from './types';

/**
 * Findings a Widerspruchsbrief could actually contest: excludes rows already
 * within normal range (`status === 'ok'`), the informational "this category
 * is missing from your statement" hints (`missing_category` — a prompt to
 * check, not something to dispute), and the aggregate total-vs-benchmark row
 * (`total` — a summary metric, not an itemizable line the letter argues
 * against).
 *
 * This is the exact predicate `generateLetter` uses to build its bullet list,
 * extracted so every gate that promises "there is something to contest" (the
 * Paywall, the letter itself, the AI re-formulation) can never drift out of
 * sync with what the letter will actually contain. Before this existed,
 * `ResultsDashboard` decided whether to offer the Paywall from
 * `alertCount + warningCount > 0`, which over-counts: a `missing_category`
 * warning bumps that sum without adding anything the letter renders, so a
 * statement whose ONLY irregularity was a missing category could still be
 * sold a report whose letter has nothing in it (BEFUND 3c in
 * .superpowers/sdd/2026-07-28-handyfoto-delta/golive-payment-report.md).
 */
export function contestableFindings(results: CheckResult[]): CheckResult[] {
  return results.filter(r => r.status !== 'ok' && r.ruleId !== 'missing_category' && r.ruleId !== 'total');
}
