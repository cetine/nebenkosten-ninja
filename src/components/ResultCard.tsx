import type { CheckResult } from '../engine/types';
import { de } from '../i18n/de';
import { FORMAL_LABELS } from './formalLabels';

type StatusConfig = {
  square: string;
  text: string;
  bar: string;
  label: string;
};

const STATUS_CONFIG: Record<string, StatusConfig> = {
  ok: {
    square: 'bg-ok',
    text: 'text-ok',
    bar: 'bg-ok',
    label: de.results.statusOk,
  },
  warning: {
    square: 'bg-warn',
    text: 'text-warn',
    bar: 'bg-warn',
    label: de.results.statusWarning,
  },
  alert: {
    square: 'bg-alert',
    text: 'text-alert',
    bar: 'bg-alert',
    label: de.results.statusAlert,
  },
};

/** Eine Befund-Zeile im Prüfbericht: Hairline-Rahmen, Status-Quadrat, Mono-Referenzen */
export function ResultCard({ result }: { result: CheckResult }) {
  const config = STATUS_CONFIG[result.status];

  return (
    <article className="bg-surface border border-line rounded-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-1.5">
        <h4 className="flex items-center gap-2.5 text-[15px] font-heading font-semibold text-ink">
          <span aria-hidden="true" className={`w-2 h-2 rounded-[2px] flex-shrink-0 ${config.square}`} />
          {FORMAL_LABELS[result.category] ?? result.category}
        </h4>
        <span className={`font-mono text-[11px] ${config.text}`}>{config.label}</span>
      </div>

      <p className="text-sm text-ink-soft font-body leading-relaxed">{result.message}</p>

      {result.details && (
        <p className="text-[13px] text-ink-faint font-body mt-2 leading-relaxed">{result.details}</p>
      )}

      {/* Benchmark-Vergleich gegen den Betriebskostenspiegel */}
      {result.actualPerSqm !== undefined && result.benchmarkPerSqm !== undefined && (
        <div className="mt-3.5 space-y-1.5">
          <div className="flex items-center justify-between gap-3 font-mono text-[11px] text-ink-faint tabular-nums">
            <span>
              {de.results.yourValue}: <span className="font-semibold text-ink">{result.actualPerSqm.toFixed(2)}</span> {de.results.perSqmLabel}
            </span>
            <span>
              {de.results.nationalAverage}: {result.benchmarkPerSqm.toFixed(2)}
            </span>
          </div>
          <div className="relative h-1 bg-line rounded-full overflow-hidden">
            <div
              className={`absolute inset-y-0 left-0 rounded-full ${config.bar} origin-left animate-[barGrow_0.6s_ease-out]`}
              style={{
                width: `${Math.min((result.actualPerSqm / (result.benchmarkPerSqm * 2)) * 100, 100)}%`,
              }}
            />
            <div className="absolute top-0 h-full w-0.5 bg-ink-faint" style={{ left: '50%' }} />
          </div>
          <div className="flex justify-between font-mono text-[10px] text-ink-faint tabular-nums">
            <span>0</span>
            <span>{'←'} Durchschnitt</span>
            <span>{(result.benchmarkPerSqm * 2).toFixed(2)}</span>
          </div>
        </div>
      )}

      {result.legalRef && (
        <p className="font-mono text-[11px] text-ink-faint mt-3">{result.legalRef}</p>
      )}
    </article>
  );
}
