import { useState } from 'react';
import type { CheckResult, ResultSummary, UserInput } from '../engine/types';
import type { ExtractedStatement } from '../pdf/parseStatementText';
import type { Einwendungsfrist } from '../engine/dates';
import { isEinwendungsfristAbgelaufen } from '../engine/dates';
import { contestableFindings } from '../engine/contestableFindings';
import { buildEinwendungsfristIcs } from '../calendar/buildIcs';
import { downloadIcs } from '../calendar/downloadIcs';
import { ResultCard } from './ResultCard';
import { FORMAL_LABELS } from './formalLabels';
import { Paywall } from './Paywall';
import { LetterView } from './LetterView';
import { AiReport } from './AiReport';
import { de } from '../i18n/de';
import { track } from '../analytics/track';
import { RotateCcw, Lock, CalendarPlus } from 'lucide-react';

type Props = {
  results: CheckResult[];
  summary: ResultSummary;
  billingPeriodMonths: number;
  /** Ende der 12-Monats-Einwendungsfrist (§556 Abs. 3 S. 5–6 BGB), falls das Zugangsdatum bekannt ist */
  einwendungsfrist?: Einwendungsfrist;
  unlocked: boolean;
  /** True while an existing unlock is being re-verified with the server */
  verifying?: boolean;
  /** True if a local unlock claim exists but the server could not confirm or
   *  deny it (network/server error) — the claim was NOT deleted; show that
   *  instead of the Paywall so it doesn't look like the purchase is gone. */
  unlockUnverifiable?: boolean;
  /** Retries a re-verification that came back unlockUnverifiable */
  onRetryVerification?: () => void;
  /** Fingerprint of the report on screen: binds the checkout to this exact bill */
  reportKey: string;
  letterText: string;
  /** The analysed input: used by the optional AI formulation */
  input?: UserInput;
  /** Raw PDF text, if available: enables the optional AI re-extraction */
  statementText?: string;
  /** Applies AI-found positions and re-runs the analysis */
  onAiApply?: (statement: ExtractedStatement) => void;
  onBeforeRedirect: () => void;
  onReset: () => void;
  /** Zurück in den Prüfbogen, ohne die Eingaben zu verwerfen */
  onEditInput: () => void;
};

function scoreColor(score: number): string {
  if (score >= 80) return 'var(--color-ok)';
  if (score >= 55) return 'var(--color-warn)';
  return 'var(--color-alert)';
}

/** Typografisches Verdikt: große Tabular-Zahl + schmaler Meter, kein Gauge */
function ScoreBlock({ score }: { score: number }) {
  const color = scoreColor(score);
  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint mb-2">{de.results.scoreLabel}</p>
      <p className="font-heading text-5xl font-extrabold tracking-tight leading-none tabular-nums" style={{ color }}>
        {score}
        <span className="text-xl font-semibold text-ink-faint">/100</span>
      </p>
      <div className="mt-3 h-1 max-w-[10rem] bg-line rounded-full overflow-hidden">
        <div
          className="h-full rounded-full origin-left animate-[barGrow_0.6s_ease-out]"
          style={{ width: `${score}%`, background: color }}
        />
      </div>
    </div>
  );
}

function LockedFindingRow({ result }: { result: CheckResult }) {
  const label = FORMAL_LABELS[result.category] ?? result.category;
  const isAlert = result.status === 'alert';
  // Grund statt Schweregrad, wo die Regel einen nennt (siehe de.results.lockedReason).
  // per_sqm hat keinen Eintrag — dort IST der Schweregrad der Grund.
  const reason = de.results.lockedReason[result.ruleId]
    ?? (isAlert ? de.results.statusAlert : de.results.statusWarning);

  return (
    <div className="flex items-center gap-3.5 bg-surface border border-line rounded-card px-5 py-4">
      <span aria-hidden="true" className={`w-2 h-2 rounded-[2px] flex-shrink-0 ${isAlert ? 'bg-alert' : 'bg-warn'}`} />
      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2.5 mb-0.5">
          <span className="text-sm font-body font-semibold text-ink">{label}</span>
          <span className={`font-mono text-[11px] ${isAlert ? 'text-alert' : 'text-warn'}`}>
            {reason}
          </span>
        </div>
        {/* Locked content must NOT reach the DOM: a CSS blur over the real
            message is removable in DevTools. Render a static teaser instead. */}
        <p className="text-xs text-ink-faint font-body blur-[5px] select-none truncate" aria-hidden="true">
          {de.results.lockedTeaser}
        </p>
      </div>
      <Lock size={15} className="text-ink-faint flex-shrink-0" aria-hidden="true" />
    </div>
  );
}

export function ResultsDashboard({
  results, summary, billingPeriodMonths, einwendungsfrist, unlocked, verifying, unlockUnverifiable,
  onRetryVerification, reportKey, letterText,
  input, statementText, onAiApply, onBeforeRedirect, onReset, onEditInput,
}: Props) {
  const [aiLetter, setAiLetter] = useState<string | null>(null);
  const positionResults = results.filter(r => !r.category.startsWith('_') && r.ruleId !== 'missing_category');
  const formalResults = results.filter(r => r.category.startsWith('_') && r.category !== '_total');
  const infoResults = results.filter(r => r.ruleId === 'missing_category');
  const totalResult = results.find(r => r.category === '_total');
  // What the Widerspruchsbrief would actually contest (same predicate
  // generateLetter uses) — NOT alertCount + warningCount, which over-counts:
  // a missing_category hint is a warning but generates no letter bullet, so a
  // statement whose only irregularity was a missing category would pass the
  // old count while the letter comes back empty (BEFUND 3c, golive-payment-report.md).
  const contestable = contestableFindings(results);
  const hasFindings = contestable.length > 0;

  // A sorted COPY, not a sort-in-place of `contestable`: the AiReport findings
  // prop below reuses `contestable` and must keep the rules' natural order
  // (unrelated to display ranking), so `contestable` itself must stay untouched.
  const flagged = [...contestable]
    .sort((a, b) => (b.savingPotentialEur ?? 0) - (a.savingPotentialEur ?? 0));
  const sampleFinding = flagged[0];
  const lockedFindings = flagged.slice(1);
  const okCount = positionResults.filter(r => r.status === 'ok').length;

  return (
    <div className="animate-[fadeSlideIn_0.3s_ease-out]">
      <h2 className="font-heading text-3xl font-extrabold tracking-tight text-ink mb-2">{de.results.title}</h2>
      <p className="font-mono text-[11px] text-ink-faint mb-8 tabular-nums">
        {positionResults.length} {positionResults.length === 1 ? 'Position' : 'Positionen'} geprüft · Zeitraum {billingPeriodMonths} {billingPeriodMonths === 1 ? 'Monat' : 'Monate'}
      </p>

      {billingPeriodMonths < 12 && (
        <p className="text-sm text-ink-soft font-body mb-4 max-w-2xl">
          {de.results.annualizedNote.replace('{months}', String(billingPeriodMonths))}
        </p>
      )}

      {einwendungsfrist ? (
        isEinwendungsfristAbgelaufen(einwendungsfrist, new Date()) ? (
          // Abgelaufene Frist: kein Download-Knopf, denn die erzeugten
          // Termine lägen in der Vergangenheit und Kalender importieren sie
          // klaglos ohne Wirkung (BEFUND 3) — der Text nennt die Ausnahme aus
          // §556 Abs. 3 S. 6 BGB, statt die Nutzerin fälschlich für rechtlos
          // zu erklären.
          <div className="mb-4 max-w-2xl">
            <p className="text-sm text-ink-soft font-body">
              {de.results.einwendungsfristAbgelaufen.replace('{date}', einwendungsfrist.label)}
            </p>
          </div>
        ) : (
          <div className="mb-4 max-w-2xl">
            <p className="text-sm text-ink-soft font-body">
              {de.results.einwendungsfrist.replace('{date}', einwendungsfrist.label)}
            </p>
            <button
              type="button"
              onClick={() => {
                track('ics_downloaded');
                downloadIcs(
                  buildEinwendungsfristIcs({
                    deadline: einwendungsfrist.date,
                    disputedTotalEur: summary.totalSavingPotentialEur,
                    now: new Date(),
                    reportKey,
                  }),
                  'einwendungsfrist-nebenkostenabrechnung.ics'
                );
              }}
              className="mt-2 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint hover:text-ink transition-colors duration-150"
            >
              <CalendarPlus size={14} aria-hidden="true" />
              {de.results.calendarButton}
            </button>
            <p className="mt-1 text-xs text-ink-faint font-body">{de.results.calendarHint}</p>
          </div>
        )
      ) : (
        <div className="mb-4 max-w-2xl">
          <p className="text-sm text-ink-soft font-body">{de.results.calendarMissingDate}</p>
          <button
            type="button"
            onClick={onEditInput}
            className="mt-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint hover:text-ink transition-colors duration-150 underline decoration-line underline-offset-2"
          >
            {de.results.calendarMissingDateAction}
          </button>
        </div>
      )}

      {/* Verdikt: Doppellinie, drei Kennzahlen, dokumentarisch */}
      <section className="border-y-2 border-ink py-7 mb-10">
        <div className="grid sm:grid-cols-3 gap-x-8 gap-y-7">
          <ScoreBlock score={summary.score} />

          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint mb-2">Befunde</p>
            <div className="space-y-1.5">
              {summary.alertCount > 0 && (
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span aria-hidden="true" className="w-2 h-2 rounded-[2px] bg-alert" />
                  {de.results.alertCount.replace('{count}', String(summary.alertCount))}
                </p>
              )}
              {summary.warningCount > 0 && (
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span aria-hidden="true" className="w-2 h-2 rounded-[2px] bg-warn" />
                  {de.results.warningCount.replace('{count}', String(summary.warningCount))}
                </p>
              )}
              {!hasFindings && (
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <span aria-hidden="true" className="w-2 h-2 rounded-[2px] bg-ok" />
                  {de.results.noIssues}
                </p>
              )}
              {okCount > 0 && (
                <p className="flex items-center gap-2 text-sm text-ink-soft">
                  <span aria-hidden="true" className="w-2 h-2 rounded-[2px] bg-ok" />
                  {okCount} Positionen im Normalbereich
                </p>
              )}
            </div>
          </div>

          {summary.totalSavingPotentialEur > 0 ? (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint mb-2">{de.results.savingTeaser}</p>
              <p className="font-heading text-5xl font-extrabold tracking-tight leading-none text-green tabular-nums">
                {summary.totalSavingPotentialEur.toLocaleString('de-DE')}<span className="text-xl font-semibold"> €</span>
              </p>
            </div>
          ) : <div className="hidden sm:block" />}
        </div>

        {totalResult && totalResult.actualPerSqm !== undefined && totalResult.benchmarkPerSqm !== undefined && (
          <p className="text-sm text-ink-soft font-body mt-6 pt-5 border-t border-line leading-relaxed tabular-nums">
            {totalResult.message} ({totalResult.actualPerSqm.toFixed(2)} {de.results.perSqmLabel}, {de.results.nationalAverage}: {totalResult.benchmarkPerSqm.toFixed(2)})
            {totalResult.status === 'ok' && hasFindings && ` ${de.rules.totalWithinRangeButFindings}`}
          </p>
        )}
      </section>

      {unlocked ? (
        <>
          <p className="flex items-center gap-2 mb-2 text-sm font-semibold text-green">
            <span aria-hidden="true" className="w-2 h-2 rounded-[2px] bg-green" />
            {de.paywall.unlocked}
          </p>
          {/* Die Freischaltung endet mit dem Tab (siehe `store()` in payment/client.ts). Wer das
              erst nach dem Schliessen merkt, fordert zu Recht sein Geld zurueck - der Hinweis
              gehoert deshalb dorthin, wo der Report auftaucht, nicht nur in die AGB. */}
          <p className="mb-5 text-sm font-body text-ink-soft">{de.paywall.unlockedSaveHint}</p>
          <div className="space-y-2.5">
            {formalResults.map((r, i) => <ResultCard key={`formal-${i}`} result={r} />)}
            {positionResults.length > 0 && (
              <>
                <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint pt-4 pb-1">Einzelpositionen</h3>
                {positionResults.map((r, i) => <ResultCard key={`pos-${i}`} result={r} />)}
              </>
            )}
            {infoResults.length > 0 && (
              <>
                <h3 className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint pt-4 pb-1">Hinweise</h3>
                {infoResults.map((r, i) => <ResultCard key={`info-${i}`} result={r} />)}
              </>
            )}
          </div>
          {(hasFindings || statementText) && onAiApply && (
            <AiReport
              findings={contestable}
              input={input}
              statementText={statementText}
              onApply={statement => { setAiLetter(null); onAiApply(statement); }}
              onLetter={setAiLetter}
            />
          )}
          {hasFindings && <LetterView letterText={aiLetter ?? letterText} />}
        </>
      ) : (
        <>
          {sampleFinding && (
            <section className="mb-8">
              <h3 className="font-heading text-xl font-bold text-ink mb-3">
                {de.results.sampleFindingTitle}
              </h3>
              <ResultCard result={sampleFinding} />
            </section>
          )}

          {lockedFindings.length > 0 && (
            <section className="mb-8">
              <h3 className="font-heading text-xl font-bold text-ink mb-3">
                {de.results.lockedTitle}
              </h3>
              <div className="space-y-2.5">
                {lockedFindings.map((r, i) => <LockedFindingRow key={`locked-${i}`} result={r} />)}
              </div>
              {okCount > 0 && (
                <p className="text-xs text-ink-faint font-body mt-3">
                  {de.results.lockedOkNote.replace('{count}', String(okCount))}
                </p>
              )}
            </section>
          )}

          {!verifying && (
            unlockUnverifiable ? (
              // BEFUND 1: a network/server hiccup during re-verification must
              // never look like "you haven't paid" — showing the Paywall here
              // would invite a second payment for a report the user already
              // unlocked.
              <div className="rounded-card bg-surface border border-line p-6 sm:p-7">
                <p className="text-sm text-ink font-body leading-relaxed">{de.paywall.unverifiable}</p>
                {onRetryVerification && (
                  <button
                    type="button"
                    onClick={onRetryVerification}
                    className="mt-4 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint hover:text-ink transition-colors duration-150"
                  >
                    {de.paywall.retryVerification}
                  </button>
                )}
              </div>
            ) : hasFindings ? (
              <Paywall reportKey={reportKey} onBeforeRedirect={onBeforeRedirect} />
            ) : (
              // BEFUND 3(c): a clean bill has nothing a Widerspruchsbrief could
              // contest — the letter (see the `hasFindings` gate around
              // LetterView above) would render empty. Selling the Komplett-Report
              // anyway would be a paid, undelivered product (and a misleading
              // commercial practice under the UWG), so we don't offer it at all
              // rather than caveat it after the fact.
              <div className="rounded-card bg-surface border border-line p-6 sm:p-7">
                <p className="text-sm font-semibold text-green mb-2">{de.paywall.noFindingsTitle}</p>
                <p className="text-sm text-ink font-body leading-relaxed">{de.paywall.noFindingsText}</p>
              </div>
            )
          )}
        </>
      )}

      <button
        onClick={onReset}
        className="flex items-center gap-2 mx-auto mt-10 px-6 py-3 rounded-btn bg-surface border border-line-strong text-ink font-body font-semibold text-sm hover:border-ink active:translate-y-px transition-[border-color] duration-150 ease-out cursor-pointer"
      >
        <RotateCcw size={15} aria-hidden="true" />
        {de.form.resetButton}
      </button>
    </div>
  );
}
