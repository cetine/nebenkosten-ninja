import type { CheckResult, ResultSummary } from '../engine/types';
import { ResultCard } from './ResultCard';
import { Paywall } from './Paywall';
import { LetterView } from './LetterView';
import { de } from '../i18n/de';
import { RotateCcw, AlertTriangle, XCircle, CheckCircle2, Sparkles } from 'lucide-react';

type Props = {
  results: CheckResult[];
  summary: ResultSummary;
  billingPeriodMonths: number;
  unlocked: boolean;
  letterText: string;
  onBeforeRedirect: () => void;
  onReset: () => void;
};

function scoreColor(score: number): string {
  if (score >= 80) return '#34c759';
  if (score >= 55) return '#ff9f0a';
  return '#ff375f';
}

function ScoreRing({ score }: { score: number }) {
  const r = 54;
  const circumference = 2 * Math.PI * r;
  const filled = (score / 100) * circumference;
  const color = scoreColor(score);

  return (
    <div className="relative w-36 h-36 animate-[score-pop_0.5s_ease-out]">
      <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="#e5e5ea" strokeWidth="11" />
        <circle
          cx="64" cy="64" r={r} fill="none"
          stroke={color} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={`${filled} ${circumference - filled}`}
          className="animate-[ring-draw_1s_ease-out]"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-4xl font-extrabold" style={{ color }}>{score}</span>
        <span className="text-[10px] text-[#86868b] font-body uppercase tracking-wider">{de.results.scoreLabel}</span>
      </div>
    </div>
  );
}

export function ResultsDashboard({
  results, summary, billingPeriodMonths, unlocked, letterText, onBeforeRedirect, onReset,
}: Props) {
  const positionResults = results.filter(r => !r.category.startsWith('_') && r.ruleId !== 'missing_category');
  const formalResults = results.filter(r => r.category.startsWith('_') && r.category !== '_total');
  const infoResults = results.filter(r => r.ruleId === 'missing_category');
  const totalResult = results.find(r => r.category === '_total');
  const hasFindings = summary.alertCount + summary.warningCount > 0;

  const detailCards = (
    <div className="space-y-3">
      {formalResults.length > 0 && formalResults.map((r, i) => <ResultCard key={`formal-${i}`} result={r} />)}
      {positionResults.length > 0 && (
        <>
          <h3 className="font-heading text-sm font-bold text-[#86868b] uppercase tracking-wider pt-2">Einzelpositionen</h3>
          {positionResults.map((r, i) => <ResultCard key={`pos-${i}`} result={r} />)}
        </>
      )}
      {infoResults.length > 0 && (
        <>
          <h3 className="font-heading text-sm font-bold text-[#86868b] uppercase tracking-wider pt-2">Hinweise</h3>
          {infoResults.map((r, i) => <ResultCard key={`info-${i}`} result={r} />)}
        </>
      )}
    </div>
  );

  return (
    <div className="animate-[fadeSlideIn_0.3s_ease-out]">
      <h2 className="font-heading text-2xl font-semibold text-[#1d1d1f] mb-5">{de.results.title}</h2>

      {billingPeriodMonths < 12 && (
        <div className="bg-[#0071e3]/5 border border-[#0071e3]/20 rounded-2xl p-4 mb-5 text-sm text-[#0071e3] font-body">
          {de.results.annualizedNote.replace('{months}', String(billingPeriodMonths))}
        </div>
      )}

      {/* Free summary: score + counts + savings */}
      <div className="bg-[#f5f5f7] rounded-3xl p-8 sm:p-10 mb-6">
        <div className="flex flex-col sm:flex-row items-center gap-8 sm:gap-12 justify-center">
          <ScoreRing score={summary.score} />
          <div className="flex flex-col items-center sm:items-start gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              {summary.alertCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#ff375f] text-sm font-heading font-semibold">
                  <XCircle size={14} />
                  {de.results.alertCount.replace('{count}', String(summary.alertCount))}
                </span>
              )}
              {summary.warningCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#ff9f0a] text-sm font-heading font-semibold">
                  <AlertTriangle size={14} />
                  {de.results.warningCount.replace('{count}', String(summary.warningCount))}
                </span>
              )}
              {!hasFindings && (
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#34c759] text-sm font-heading font-semibold">
                  <CheckCircle2 size={14} />
                  {de.results.noIssues}
                </span>
              )}
            </div>
            {summary.totalSavingPotentialEur > 0 && (
              <div className="text-center sm:text-left">
                <p className="text-xs text-[#86868b] font-body uppercase tracking-wider mb-0.5">{de.results.savingTeaser}</p>
                <p className="font-heading text-4xl font-extrabold text-[#248a3d]">
                  {summary.totalSavingPotentialEur.toLocaleString('de-DE')} €
                </p>
              </div>
            )}
          </div>
        </div>

        {totalResult && totalResult.actualPerSqm !== undefined && totalResult.benchmarkPerSqm !== undefined && (
          <p className="text-sm text-[#86868b] font-body text-center mt-7 leading-relaxed">
            {totalResult.message} ({totalResult.actualPerSqm.toFixed(2)} {de.results.perSqmLabel}, {de.results.nationalAverage}: {totalResult.benchmarkPerSqm.toFixed(2)})
          </p>
        )}
      </div>

      {/* Detail findings: locked behind paywall, or fully visible */}
      {unlocked ? (
        <>
          <div className="inline-flex items-center gap-1.5 mb-4 px-3.5 py-2 rounded-xl bg-[#34c759]/10 text-[#248a3d] text-sm font-heading font-semibold">
            <Sparkles size={14} />
            {de.paywall.unlocked}
          </div>
          {detailCards}
          {hasFindings && <LetterView letterText={letterText} />}
        </>
      ) : (
        <div className="relative">
          <h3 className="font-heading text-lg font-semibold text-[#1d1d1f] mb-4">{de.results.findingsLocked}</h3>
          <div className="relative">
            <div className="blur-[7px] select-none pointer-events-none opacity-70" aria-hidden="true">
              {detailCards}
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-white/10 via-white/60 to-white" />
            <div className="absolute inset-x-0 top-8 sm:top-12 px-2 sm:px-8">
              <Paywall
                teaserCategory={summary.topFinding?.category.replace(/^_deadline$/, 'Abrechnungsfrist')}
                teaserSavingEur={summary.topFinding?.savingPotentialEur}
                onBeforeRedirect={onBeforeRedirect}
              />
            </div>
            {/* spacer so the absolutely positioned paywall never overflows short lists */}
            <div className="h-[300px] sm:h-60" />
          </div>
        </div>
      )}

      <button
        onClick={onReset}
        className="flex items-center gap-2 mx-auto mt-10 px-6 py-3 rounded-2xl bg-[#f5f5f7] text-[#1d1d1f] font-heading font-semibold text-sm hover:bg-[#e8e8ed] active:scale-[0.98] transition-all cursor-pointer"
      >
        <RotateCcw size={15} />
        {de.form.resetButton}
      </button>
    </div>
  );
}
