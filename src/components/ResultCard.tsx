import type { CheckResult } from '../engine/types';
import { de } from '../i18n/de';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const CATEGORY_EMOJI: Record<string, string> = {
  'Heizkosten': '\u{1F525}',
  'Warmwasser': '\u{1F6BF}',
  'Wasser/Abwasser': '\u{1F4A7}',
  'Grundsteuer': '\u{1F3DB}',
  'Muellabfuhr': '\u{1F5D1}',
  'Gebaeudereinigung': '\u{1F9F9}',
  'Gartenpflege': '\u{1F333}',
  'Aufzug': '\u{1F6D7}',
  'Strassenreinigung': '\u{1F6E3}',
  'Beleuchtung (Allgemeinflaechen)': '\u{1F4A1}',
  'Schornsteinfeger': '\u{1F32C}',
  'Versicherungen': '\u{1F6E1}',
  'Hausmeister': '\u{1F527}',
  'Gemeinschaftsantenne/Kabel': '\u{1F4E1}',
  'Sonstige Betriebskosten': '\u{1F4CB}',
};

type StatusConfig = {
  border: string;
  bgTint: string;
  icon: LucideIcon;
  iconColor: string;
  label: string;
  barColor: string;
};

const STATUS_CONFIG: Record<string, StatusConfig> = {
  ok: {
    border: 'border-l-emerald-500',
    bgTint: 'bg-emerald-50/30',
    icon: CheckCircle2,
    iconColor: 'text-emerald-500',
    label: de.results.statusOk,
    barColor: 'bg-emerald-500',
  },
  warning: {
    border: 'border-l-amber-500',
    bgTint: 'bg-amber-50/30',
    icon: AlertTriangle,
    iconColor: 'text-amber-500',
    label: de.results.statusWarning,
    barColor: 'bg-amber-500',
  },
  alert: {
    border: 'border-l-red-500',
    bgTint: 'bg-red-50/30',
    icon: XCircle,
    iconColor: 'text-red-500',
    label: de.results.statusAlert,
    barColor: 'bg-red-500',
  },
};

export function ResultCard({ result }: { result: CheckResult }) {
  const config = STATUS_CONFIG[result.status];
  const Icon = config.icon;
  const emoji = CATEGORY_EMOJI[result.category];
  const isFormal = result.category.startsWith('_');

  return (
    <div className={`${config.bgTint} rounded-xl border border-stone-200/60 border-l-4 ${config.border} p-4 sm:p-5 shadow-sm transition-all duration-200 hover:shadow-md`}>
      <div className="flex items-start gap-3">
        {/* Emoji or icon */}
        <div className="flex-shrink-0 mt-0.5">
          {emoji && !isFormal ? (
            <span className="text-xl leading-none" role="img" aria-hidden="true">{emoji}</span>
          ) : (
            <Icon size={20} className={config.iconColor} />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {/* Header row */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <h4 className="text-sm font-heading font-bold text-stone-800">
              {result.category === '_total' ? de.results.totalSummary : result.category}
            </h4>
            <span className={`inline-flex items-center gap-1 text-[11px] font-body font-medium px-2.5 py-1 rounded-full ${
              result.status === 'ok' ? 'bg-emerald-100/80 text-emerald-700' :
              result.status === 'warning' ? 'bg-amber-100/80 text-amber-700' :
              'bg-red-100/80 text-red-700'
            }`}>
              <Icon size={11} />
              {config.label}
            </span>
          </div>

          {/* Message */}
          <p className="text-sm text-stone-600 font-body leading-relaxed">{result.message}</p>

          {/* Details */}
          {result.details && (
            <p className="text-xs text-stone-400 font-body mt-2 leading-relaxed">{result.details}</p>
          )}

          {/* Benchmark comparison bar */}
          {result.actualPerSqm !== undefined && result.benchmarkPerSqm !== undefined && (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-body">
                <span className="text-stone-500">
                  {de.results.yourValue}: <span className="font-semibold text-stone-700">{result.actualPerSqm.toFixed(2)}</span> {de.results.perSqmLabel}
                </span>
                <span className="text-stone-400">
                  {de.results.nationalAverage}: {result.benchmarkPerSqm.toFixed(2)}
                </span>
              </div>
              {/* Visual comparison bar */}
              <div className="relative h-1.5 bg-stone-100 rounded-full overflow-hidden">
                <div
                  className={`absolute inset-y-0 left-0 rounded-full ${config.barColor} transition-all duration-700`}
                  style={{
                    width: `${Math.min((result.actualPerSqm / (result.benchmarkPerSqm * 2)) * 100, 100)}%`,
                  }}
                />
                {/* Average marker */}
                <div
                  className="absolute top-0 h-full w-0.5 bg-stone-400"
                  style={{ left: '50%' }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-stone-400 font-body">
                <span>0</span>
                <span className="text-stone-500 font-medium">\u2190 Durchschnitt</span>
                <span>{(result.benchmarkPerSqm * 2).toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Legal reference */}
          {result.legalRef && (
            <p className="text-[11px] text-stone-400 font-body mt-2.5 flex items-center gap-1">
              <span className="inline-block w-1 h-1 rounded-full bg-stone-300" />
              {result.legalRef}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
