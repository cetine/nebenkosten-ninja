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
  if (score >= 80) return '#2e9e5b';
  if (score >= 55) return '#d98b1f';
  return '#c23b4b';
}

function ScoreRing({ score }: { score: number }) {
  const r = 54;
  const circumference = 2 * Math.PI * r;
  const filled = (score / 100) * circumference;
  const color = scoreColor(score);

  return (
    <div className="relative w-36 h-36 animate-[score-pop_0.5s_ease-out]">
      <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#e8e5dc" strokeWidth="11" />
        <circle
          cx="64" cy="64" r={r} fill="none"
          stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference - filled}`}
          className="animate-[ring-draw_1s_ease-out]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-4xl font-semibold" style={{ color }}>{score}</span>
        <span className="text-[10px] text-[#75736c] font-body uppercase tracking-wider">{de.results.scoreLabel}</span>
      </div>
    </div>
  );
}

function LockedFindingRow({ result }: { result: CheckResult }) {
  const isFormal = result.category.startsWith('_');
  const label = FORMAL_LABELS[result.category] ?? result.category;
  const severityColor = result.status === 'alert' ? '#c23b4b' : '#d98b1f';
  const severityLabel = result.status === 'alert' ? de.results.statusAlert : de.results.statusWarning;
  const SeverityIcon = result.status === 'alert' ? XCircle : AlertTriangle;

  return (
    <div className="flex items-center gap-3.5 bg-white border border-[#ddd9cd] rounded-xl px-5 py-4">
      {isFormal
        ? <FileText size={18} strokeWidth={1.8} className="text-[#75736c] flex-shrink-0" />
        : <CategoryIcon category={result.category} size={18} strokeWidth={1.8} className="text-[#75736c] flex-shrink-0" />}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2.5 mb-0.5">
          <span className="text-sm font-body font-semibold text-[#1d1d1f]">{label}</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-body font-medium" style={{ color: severityColor }}>
            <SeverityIcon size={11} />
            {severityLabel}
          </span>
        </div>
        <p className="text-xs text-[#75736c] font-body blur-[5px] select-none truncate" aria-hidden="true">
          {result.message}
        </p>
      </div>
      <Lock size={15} className="text-[#75736c] flex-shrink-0" />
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
      <h2 className="font-heading text-3xl font-semibold text-[#1d1d1f] mb-6">{de.results.title}</h2>

      {billingPeriodMonths < 12 && (
        <div className="bg-white border border-[#ddd9cd] rounded-xl p-4 mb-5 text-sm text-[#52514c] font-body">
          {de.results.annualizedNote.replace('{months}', String(billingPeriodMonths))}
        </div>
      )}

      {einwendungsfristEnd && (
        <div className="bg-[#0d7a4f]/5 border border-[#0d7a4f]/20 rounded-xl p-4 mb-5 text-sm text-[#0d7a4f] font-body">
          {de.results.einwendungsfrist.replace('{date}', einwendungsfristEnd)}
        </div>
      )}

      {/* Free summary: score + counts + savings */}
      <div className="bg-white border border-[#ddd9cd] rounded-2xl p-7 sm:p-9 mb-8">
        <div className="flex flex-col sm:flex-row items-center gap-8 sm:gap-12 justify-center">
          <ScoreRing score={summary.score} />
          <div className="flex flex-col items-center sm:items-start gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {summary.alertCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#c23b4b]/8 text-[#c23b4b] text-sm font-body font-semibold">
                  <XCircle size={14} />
                  {de.results.alertCount.replace('{count}', String(summary.alertCount))}
                </span>
              )}
              {summary.warningCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#d98b1f]/10 text-[#a96b14] text-sm font-body font-semibold">
                  <AlertTriangle size={14} />
                  {de.results.warningCount.replace('{count}', String(summary.warningCount))}
                </span>
              )}
              {!hasFindings && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2e9e5b]/10 text-[#2e9e5b] text-sm font-body font-semibold">
                  <CheckCircle2 size={14} />
                  {de.results.noIssues}
                </span>
              )}
            </div>
            {summary.totalSavingPotentialEur > 0 && (
              <div className="text-center sm:text-left">
                <p className="text-xs text-[#75736c] font-body uppercase tracking-wider mb-0.5">{de.results.savingTeaser}</p>
                <p className="font-heading text-4xl font-semibold text-[#0d7a4f]">
                  {summary.totalSavingPotentialEur.toLocaleString('de-DE')} €
                </p>
              </div>
            )}
          </div>
        </div>

        {totalResult && totalResult.actualPerSqm !== undefined && totalResult.benchmarkPerSqm !== undefined && (
          <p className="text-sm text-[#75736c] font-body text-center mt-7 leading-relaxed">
            {totalResult.message} ({totalResult.actualPerSqm.toFixed(2)} {de.results.perSqmLabel}, {de.results.nationalAverage}: {totalResult.benchmarkPerSqm.toFixed(2)})
          </p>
        )}
      </div>

      {unlocked ? (
        <>
          <div className="inline-flex items-center gap-1.5 mb-4 px-3 py-1.5 rounded-lg bg-[#2e9e5b]/10 text-[#0d7a4f] text-sm font-body font-semibold">
            <Sparkles size={14} />
            {de.paywall.unlocked}
          </div>
          <div className="space-y-3">
            {formalResults.map((r, i) => <ResultCard key={`formal-${i}`} result={r} />)}
            {positionResults.length > 0 && (
              <>
                <h3 className="font-body text-xs font-bold text-[#75736c] uppercase tracking-wider pt-2">Einzelpositionen</h3>
                {positionResults.map((r, i) => <ResultCard key={`pos-${i}`} result={r} />)}
              </>
            )}
            {infoResults.length > 0 && (
              <>
                <h3 className="font-body text-xs font-bold text-[#75736c] uppercase tracking-wider pt-2">Hinweise</h3>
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
              <h3 className="font-heading text-xl font-semibold text-[#1d1d1f] mb-3">
                {de.results.sampleFindingTitle}
              </h3>
              <ResultCard result={sampleFinding} />
            </section>
          )}

          {lockedFindings.length > 0 && (
            <section className="mb-8">
              <h3 className="font-heading text-xl font-semibold text-[#1d1d1f] mb-3">
                {de.results.lockedTitle}
              </h3>
              <div className="space-y-2.5">
                {lockedFindings.map((r, i) => <LockedFindingRow key={`locked-${i}`} result={r} />)}
              </div>
              {okCount > 0 && (
                <p className="text-xs text-[#75736c] font-body mt-3">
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
        className="flex items-center gap-2 mx-auto mt-10 px-6 py-3 rounded-xl bg-white border border-[#ddd9cd] text-[#1d1d1f] font-body font-semibold text-sm hover:bg-[#f1efe9] active:scale-[0.99] transition-all cursor-pointer"
      >
        <RotateCcw size={15} />
        {de.form.resetButton}
      </button>
    </div>
  );
}
