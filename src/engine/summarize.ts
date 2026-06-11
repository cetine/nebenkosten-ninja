import type { CheckResult, ResultSummary } from './types';

const ALERT_PENALTY = 15;
const WARNING_PENALTY = 7;
const MIN_SCORE = 5;

export function summarize(results: CheckResult[]): ResultSummary {
  const alerts = results.filter(r => r.status === 'alert');
  const warnings = results.filter(r => r.status === 'warning');
  const oks = results.filter(r => r.status === 'ok');

  const score = Math.max(
    MIN_SCORE,
    100 - alerts.length * ALERT_PENALTY - warnings.length * WARNING_PENALTY
  );

  const totalSavingPotentialEur = results.reduce(
    (sum, r) => sum + (r.savingPotentialEur ?? 0),
    0
  );

  const withSavings = results
    .filter(r => r.savingPotentialEur !== undefined && r.savingPotentialEur > 0)
    .sort((a, b) => (b.savingPotentialEur ?? 0) - (a.savingPotentialEur ?? 0));
  const severityRank = { alert: 0, warning: 1, ok: 2 } as const;
  const topFinding = withSavings[0]
    ?? [...results]
      .filter(r => r.status !== 'ok')
      .sort((a, b) => severityRank[a.status] - severityRank[b.status])[0];

  return {
    score,
    alertCount: alerts.length,
    warningCount: warnings.length,
    okCount: oks.length,
    totalSavingPotentialEur: Math.round(totalSavingPotentialEur),
    topFinding,
  };
}
