import { useEffect, useState } from 'react';
import { de } from '../i18n/de';
import type { CheckResult, UserInput } from '../engine/types';
import type { ExtractedStatement } from '../pdf/parseStatementText';
import {
  checkAiAvailable, runAiExtract, runAiReport,
  type AiReportResult,
} from '../payment/client';
import { FORMAL_LABELS } from './formalLabels';
import { FileSearch, Loader2 } from 'lucide-react';

type Props = {
  /** Rule-engine findings to reformulate (verdicts stay rule-based) */
  findings: CheckResult[];
  input?: UserInput;
  /** Raw PDF text, if the user uploaded one: enables AI re-extraction */
  statementText?: string;
  /** Merges AI-found positions into the form and re-runs the analysis */
  onApply: (statement: ExtractedStatement) => void;
  /** Receives the AI-drafted letter (replaces the template letter below) */
  onLetter: (letterText: string) => void;
};

type ExtractState =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'found'; statement: ExtractedStatement }
  | { kind: 'applied' }
  | { kind: 'none' }
  | { kind: 'error' };

type ReportState =
  | { kind: 'idle' }
  | { kind: 'running' }
  | { kind: 'done'; report: AiReportResult }
  | { kind: 'error' };

/** Stable id so explanations survive duplicate ruleIds across categories */
const findingKey = (r: CheckResult) => `${r.ruleId}:${r.category}`;

export function AiReport({ findings, input, statementText, onApply, onLetter }: Props) {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [consent, setConsent] = useState(false);
  const [extract, setExtract] = useState<ExtractState>({ kind: 'idle' });
  const [report, setReport] = useState<ReportState>({ kind: 'idle' });

  useEffect(() => {
    let cancelled = false;
    void checkAiAvailable().then(ok => { if (!cancelled) setAvailable(ok); });
    return () => { cancelled = true; };
  }, []);

  if (available !== true) return null;

  const handleExtract = async () => {
    if (!statementText) return;
    setExtract({ kind: 'running' });
    try {
      const result = await runAiExtract(statementText);
      if (result.positions.length === 0) {
        setExtract({ kind: 'none' });
        return;
      }
      setExtract({ kind: 'found', statement: result });
    } catch {
      setExtract({ kind: 'error' });
    }
  };

  const handleApply = (statement: ExtractedStatement) => {
    onApply(statement);
    setExtract({ kind: 'applied' });
    // Findings changed → a previous formulation run no longer matches them.
    setReport({ kind: 'idle' });
  };

  const handleReport = async () => {
    if (!input || findings.length === 0) return;
    setReport({ kind: 'running' });
    try {
      const result = await runAiReport({
        findings: findings.map(r => ({
          ruleId: findingKey(r),
          category: FORMAL_LABELS[r.category] ?? r.category,
          status: r.status,
          message: r.message,
          details: r.details,
          legalRef: r.legalRef,
          savingPotentialEur: r.savingPotentialEur,
        })),
        billingPeriodStart: input.billingPeriodStart,
        billingPeriodEnd: input.billingPeriodEnd,
        apartmentSizeSqm: input.apartmentSizeSqm,
        nachzahlungEur: input.nachzahlungEur,
      });
      setReport({ kind: 'done', report: result });
      if (result.letterText.trim()) onLetter(result.letterText);
    } catch {
      setReport({ kind: 'error' });
    }
  };

  const explanationLabel = (ruleKey: string): string => {
    const match = findings.find(r => findingKey(r) === ruleKey);
    if (!match) return '';
    return FORMAL_LABELS[match.category] ?? match.category;
  };

  const busy = extract.kind === 'running' || report.kind === 'running';

  return (
    <section className="mt-10 bg-surface border border-line rounded-card p-6 sm:p-8">
      <h3 className="flex items-center gap-2 font-heading text-xl font-bold text-ink mb-1.5">
        <FileSearch size={17} className="text-green" aria-hidden="true" />
        {de.ai.title}
      </h3>
      <p className="text-sm text-ink-soft font-body leading-relaxed mb-5 max-w-2xl">{de.ai.subtitle}</p>

      <label className="flex items-start gap-2.5 mb-5 cursor-pointer max-w-2xl">
        <input
          type="checkbox"
          checked={consent}
          onChange={e => setConsent(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-[var(--color-green)] flex-shrink-0"
        />
        <span className="text-xs text-ink-faint font-body leading-relaxed">{de.ai.consent}</span>
      </label>

      <div className="flex flex-wrap gap-3">
        {statementText && extract.kind !== 'applied' && (
          <button
            onClick={() => void handleExtract()}
            disabled={!consent || busy}
            className="inline-flex items-center gap-2 bg-surface border border-line-strong text-ink px-5 py-3 rounded-btn font-body font-semibold text-sm whitespace-nowrap hover:border-ink disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-px transition-[border-color] duration-150 ease-out cursor-pointer"
          >
            {extract.kind === 'running' && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
            {extract.kind === 'running' ? de.ai.extractRunning : de.ai.extractButton}
          </button>
        )}
        {findings.length > 0 && (
          <button
            onClick={() => void handleReport()}
            disabled={!consent || busy || !input}
            className="inline-flex items-center gap-2 bg-green text-white px-5 py-3 rounded-btn font-body font-semibold text-sm whitespace-nowrap hover:bg-green-deep disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-px transition-[background-color] duration-150 ease-out cursor-pointer"
          >
            {report.kind === 'running' && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
            {report.kind === 'running' ? de.ai.reportRunning : de.ai.reportButton}
          </button>
        )}
      </div>

      {extract.kind === 'found' && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <p className="text-sm text-ink font-body">
            {de.ai.extractFound.replace('{count}', String(extract.statement.positions.length))}
          </p>
          <button
            onClick={() => handleApply(extract.statement)}
            className="inline-flex items-center bg-green text-white px-4 py-2 rounded-btn font-body font-semibold text-sm whitespace-nowrap hover:bg-green-deep active:translate-y-px transition-[background-color] duration-150 ease-out cursor-pointer"
          >
            {de.ai.extractApply}
          </button>
        </div>
      )}
      {extract.kind === 'applied' && (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink font-body">
          <span aria-hidden="true" className="w-2 h-2 rounded-[2px] bg-ok" />
          {de.ai.extractApplied}
        </p>
      )}
      {extract.kind === 'none' && (
        <p className="mt-4 text-sm text-ink-soft font-body">{de.ai.extractNone}</p>
      )}
      {(extract.kind === 'error' || report.kind === 'error') && (
        <p className="mt-4 text-sm text-alert font-body">{de.ai.error}</p>
      )}

      {report.kind === 'done' && (
        <div className="mt-6 border-t border-line pt-5 space-y-5">
          <div>
            <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint mb-2">
              {de.ai.summaryTitle}
            </h4>
            <p className="text-sm text-ink font-body leading-relaxed max-w-2xl">{report.report.summary}</p>
          </div>
          {report.report.explanations.length > 0 && (
            <div>
              <h4 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint mb-3">
                {de.ai.explanationsTitle}
              </h4>
              <div className="space-y-3">
                {report.report.explanations.map(e => (
                  <div key={e.ruleId} className="max-w-2xl">
                    {explanationLabel(e.ruleId) && (
                      <p className="text-sm font-semibold text-ink font-body mb-0.5">{explanationLabel(e.ruleId)}</p>
                    )}
                    <p className="text-sm text-ink-soft font-body leading-relaxed">{e.text}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          <p className="text-xs text-ink-faint font-body">{de.ai.letterNote}</p>
          <p className="font-mono text-[11px] text-ink-faint">{de.ai.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
