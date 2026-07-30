import { describe, it, expect } from 'vitest';
import { contestableFindings } from '../contestableFindings';
import type { CheckResult } from '../types';

function result(overrides: Partial<CheckResult> = {}): CheckResult {
  return { ruleId: 'test', category: 'Heizkosten', status: 'ok', message: 'msg', ...overrides };
}

describe('contestableFindings (BEFUND 3c: what the Paywall/letter must agree on)', () => {
  it('is empty for an all-ok report', () => {
    expect(contestableFindings([result(), result({ category: 'Wasser/Abwasser' })])).toEqual([]);
  });

  it('excludes missing_category hints even though they are warnings', () => {
    const missing = result({ ruleId: 'missing_category', status: 'warning', category: 'Grundsteuer' });
    expect(contestableFindings([result({ status: 'ok' }), missing])).toEqual([]);
  });

  it('excludes the aggregate total row', () => {
    const total = result({ ruleId: 'total', category: '_total', status: 'alert' });
    expect(contestableFindings([total])).toEqual([]);
  });

  it('includes a real alert/warning finding', () => {
    const alert = result({ ruleId: 'per_sqm', status: 'alert' });
    expect(contestableFindings([alert])).toEqual([alert]);
  });

  it('keeps a real finding even alongside a missing_category hint and the total row', () => {
    const alert = result({ ruleId: 'per_sqm', status: 'alert' });
    const missing = result({ ruleId: 'missing_category', status: 'warning', category: 'Grundsteuer' });
    const total = result({ ruleId: 'total', category: '_total', status: 'warning' });
    expect(contestableFindings([missing, total, alert])).toEqual([alert]);
  });
});
