import { describe, it, expect } from 'vitest';
import { summarize } from '../summarize';
import type { CheckResult } from '../types';

function result(status: CheckResult['status'], saving?: number): CheckResult {
  return {
    ruleId: 'test',
    category: 'Test',
    status,
    message: 'msg',
    savingPotentialEur: saving,
  };
}

describe('summarize', () => {
  it('returns a perfect score for no findings', () => {
    const summary = summarize([result('ok'), result('ok')]);
    expect(summary.score).toBe(100);
    expect(summary.alertCount).toBe(0);
    expect(summary.totalSavingPotentialEur).toBe(0);
    expect(summary.topFinding).toBeUndefined();
  });

  it('subtracts 15 per alert and 7 per warning', () => {
    const summary = summarize([result('alert', 200), result('alert', 100), result('warning', 50)]);
    expect(summary.score).toBe(100 - 15 - 15 - 7);
    expect(summary.alertCount).toBe(2);
    expect(summary.warningCount).toBe(1);
  });

  it('never drops below the minimum score', () => {
    const many = Array.from({ length: 20 }, () => result('alert'));
    expect(summarize(many).score).toBe(5);
  });

  it('sums saving potentials', () => {
    const summary = summarize([result('alert', 200), result('warning', 50), result('ok')]);
    expect(summary.totalSavingPotentialEur).toBe(250);
  });

  it('picks the finding with the highest saving as top finding', () => {
    const big = result('warning', 300);
    const summary = summarize([result('alert', 100), big]);
    expect(summary.topFinding).toBe(big);
  });

  it('falls back to the most severe finding when no savings are quantified', () => {
    const alert = result('alert');
    const summary = summarize([result('warning'), alert]);
    expect(summary.topFinding).toBe(alert);
  });
});
