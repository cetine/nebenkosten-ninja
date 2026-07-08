import type { CheckResult, ResultSummary } from '../engine/types';
import { ResultCard } from './ResultCard';
import { FORMAL_LABELS } from './formalLabels';
import { CategoryIcon } from './categoryIcons';
import { Paywall } from './Paywall';
import { LetterView } from './LetterView';
import { de } from '../i18n/de';
import { RotateCcw, AlertTriangle, XCircle, CheckCircle2, Sparkles, Lock, FileText } from 'lucide-react';

type Props = {
  results: CheckResult[];
  summary: ResultSummary;
  billingPeriodMonths: number;
  /** Formatted end date of the tenant's 12-month objection window (§556 Abs. 3 S. 5 BGB), if known */
  einwendungsfristEnd?: string;
  unlocked: boolean;
  letterText: string;
  onBeforeRedirect: () => void;
  onReset: () => void;
};

function scoreColor(score: number): string {
  if (score >= 80) return '#1f9d57';
  if (score >= 55) return '#b8791c';
  return '#cf4b52';
}

function ScoreRing({ score }: { score: number }) {
  const r = 54;
  const circumference = 2 * Math.PI * r;
  const filled = (score / 100) * circumference;
  const color = scoreColor(score);

  return (
    <div className="relative w-36 h-36 animate-[score-pop_0.5s_ease-out]">
      <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#e4e8e5" strokeWidth="11" />
        <circle
          cx="64" cy="64" r={r} fill="none"
          stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference - filled}`}
          className="animate-[ring-draw_1s_ease-out]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-4xl font-semibold" style={{ color }}>{score}</span>
        <span className="text-[10px] text-[#7c8387] font-body uppercase tracking-wider">{de.results.scoreLabel}</span>
      </div>
    </div>
  );
}

function LockedFindingRow({ result }: { result: CheckResult }) {
  const isFormal = result.category.startsWith('_');
  const label = FORMAL_LABELS[result.category] ?? result.category;
  const severityColor = result.status === 'alert' ? '#cf4b52' : '#b8791c';
  const severityLabel = result.status === 'alert' ? de.results.statusAlert : de.results.statusWarning;
  const SeverityIcon = result.status === 'alert' ? XCircle : AlertTriangle;

  return (
    <div className="flex items-center gap-3.5 bg-white border border-[#e4e8e5] rounded-xl px-5 py-4">
      {isFormal
        ? <FileText size={18} strokeWidth={1.8} className="text-[#7c8387] flex-shrink-0" />
        : <CategoryIcon category={result.category} size={18} strokeWidth={1.8} className="text-[#7c8387] flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2.5 mb-0.5">
          <span className="text-sm font-body font-semibold text-[#14181a]">{label}</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-body font-medium" style={{ color: severityColor }}>
            <SeverityIcon size={11} />
            {severityLabel}
          </span>
        </div>
        <p className="text-xs text-[#7c8387] font-body blur-[5px] select-none truncate" aria-hidden="true">
          {result.message}
        </p>
      </div>
      <Lock size={15} className="text-[#7c8387] flex-shrink-0" />
    </div>
  );
}

export function ResultsDashboard({
  results, summary, billingPeriodMonths, einwendungsfristEnd, unlocked, letterText, onBeforeRedirect, onReset,
}: Props) {
  const positionResults = results.filter(r => !r.category.startsWith('_') && r.ruleId !== 'missing_category');
  const formalResults = results.filter(r => r.category.startsWith('_') && r.category !== '_total');
  const infoResults = results.filter(r => r.ruleId === 'missing_category');
  const totalResult = results.find(r => r.category === '_total');
  const hasFindings = summary.alertCount + summary.warningCount > 0;

  const flagged = [...positionResults, ...formalResults]
    .filter(r => r.status !== 'ok')
    .sort((a, b) => (b.savingPotentialEur ?? 0) - (a.savingPotentialEur ?? 0));
  const sampleFinding = flagged[0];
  const lockedFindings = flagged.slice(1);
  const okCount = positionResults.filter(r => r.status === 'ok').length;

  return (
    <div className="animate-[fadeSlideIn_0.3s_ease-out]">
      <h2 className="font-heading text-3xl font-semibold text-[#14181a] mb-6">{de.results.title}</h2>

      {billingPeriodMonths < 12 && (
        <div className="bg-white border border-[#e4e8e5] rounded-xl p-4 mb-5 text-sm text-[#565d61] font-body">
          {de.results.annualizedNote.replace('{months}', String(billingPeriodMonths))}
        </div>
      )}

      {einwendungsfristEnd && (
        <div className="bg-[#0c7a46]/5 border border-[#0c7a46]/20 rounded-xl p-4 mb-5 text-sm text-[#0c7a46] font-body">
          {de.results.einwendungsfrist.replace('{date}', einwendungsfristEnd)}
        </div>
      )}

      {/* Free summary: score + counts + savings */}
      <div className="bg-white border border-[#e4e8e5] rounded-2xl p-7 sm:p-9 mb-8">
        <div className="flex flex-col sm:flex-row items-center gap-8 sm:gap-12 justify-center">
          <ScoreRing score={summary.score} />
          <div className="flex flex-col items-center sm:items-start gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {summary.alertCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#cf4b52]/8 text-[#cf4b52] text-sm font-body font-semibold">
                  <XCircle size={14} />
                  {de.results.alertCount.replace('{count}', String(summary.alertCount))}
                </span>
              )}
              {summary.warningCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#b8791c]/10 text-[#9a6415] text-sm font-body font-semibold">
                  <AlertTriangle size={14} />
                  {de.results.warningCount.replace('{count}', String(summary.warningCount))}
                </span>
              )}
              {!hasFindings && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1f9d57]/10 text-[#1f9d57] text-sm font-body font-semibold">
                  <CheckCircle2 size={14} />
                  {de.results.noIssues}
                </span>
              )}
            </div>
            {summary.totalSavingPotentialEur > 0 && (
              <div className="text-center sm:text-left">
                <p className="text-xs text-[#7c8387] font-body uppercase tracking-wider mb-0.5">{de.results.savingTeaser}</p>
                <p className="font-heading text-4xl font-semibold text-[#0c7a46]">
                  {summary.totalSavingPotentialEur.toLocaleString('de-DE')} €
                </p>
              </div>
            )}
          </div>
        </div>

        {totalResult && totalResult.actualPerSqm !== undefined && totalResult.benchmarkPerSqm !== undefined && (
          <p className="text-sm text-[#7c8387] font-body text-center mt-7 leading-relaxed">
            {totalResult.message} ({totalResult.actualPerSqm.toFixed(2)} {de.results.perSqmLabel}, {de.results.nationalAverage}: {totalResult.benchmarkPerSqm.toFixed(2)})
          </p>
        )}
      </div>

      {unlocked ? (
        <>
          <div className="inline-flex items-center gap-1.5 mb-4 px-3 py-1.5 rounded-lg bg-[#1f9d57]/10 text-[#0c7a46] text-sm font-body font-semibold">
            <Sparkles size={14} />
            {de.paywall.unlocked}
          </div>
          <div className="space-y-3">
            {formalResults.map((r, i) => <ResultCard key={`formal-${i}`} result={r} />)}
            {positionResults.length > 0 && (
              <>
                <h3 className="font-body text-xs font-bold text-[#7c8387] uppercase tracking-wider pt-2">Einzelpositionen</h3>
                {positionResults.map((r, i) => <ResultCard key={`pos-${i}`} result={r} />)}
              </>
            )}
            {infoResults.length > 0 && (
              <>
                <h3 className="font-body text-xs font-bold text-[#7c8387] uppercase tracking-wider pt-2">Hinweise</h3>
                {infoResults.map((r, i) => <ResultCard key={`info-${i}`} result={r} />)}
              </>
            )}
          </div>
          {hasFindings && <LetterView letterText={letterText} />}
        </>
      ) : (
        <>
          {sampleFinding && (
            <section className="mb-8">
              <h3 className="font-heading text-xl font-semibold text-[#14181a] mb-3">
                {de.results.sampleFindingTitle}
              </h3>
              <ResultCard result={sampleFinding} />
            </section>
          )}

          {lockedFindings.length > 0 && (
            <section className="mb-8">
              <h3 className="font-heading text-xl font-semibold text-[#14181a] mb-3">
                {de.results.lockedTitle}
              </h3>
              <div className="space-y-2.5">
                {lockedFindings.map((r, i) => <LockedFindingRow key={`locked-${i}`} result={r} />)}
              </div>
              {okCount > 0 && (
                <p className="text-xs text-[#7c8387] font-body mt-3">
                  {de.results.lockedOkNote.replace('{count}', String(okCount))}
                </p>
              )}
            </section>
          )}

          <Paywall onBeforeRedirect={onBeforeRedirect} />
        </>
      )}

      <button
        onClick={onReset}
        className="flex items-center gap-2 mx-auto mt-10 px-6 py-3 rounded-xl bg-white border border-[#e4e8e5] text-[#14181a] font-body font-semibold text-sm hover:bg-[#eef1ef] active:scale-[0.99] transition-all cursor-pointer"
      >
        <RotateCcw size={15} />
        {de.form.resetButton}
      </button>
    </div>
  );
}
