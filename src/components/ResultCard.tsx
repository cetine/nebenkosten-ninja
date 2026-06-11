import type { CheckResult } from '../engine/types';
import { de } from '../i18n/de';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const CATEGORY_EMOJI: Record<string, string> = {
  'Heizkosten': '\u{1F525}',
  'Warmwasser': '\u{1F6BF}',
  'Wasser/Abwasser': '\u{1F4A7}',
  'Grundsteuer': '\u{1F3DB}',
  'Müllabfuhr': '\u{1F5D1}',
  'Gebäudereinigung': '\u{1F9F9}',
  'Gartenpflege': '\u{1F333}',
  'Aufzug': '\u{1F6D7}',
  'Straßenreinigung': '\u{1F6E3}',
  'Beleuchtung (Allgemeinflächen)': '\u{1F4A1}',
  'Schornsteinfeger': '\u{1F32C}',
  'Versicherungen': '\u{1F6E1}',
  'Hausmeister': '\u{1F527}',
  'Gemeinschaftsantenne/Kabel': '\u{1F4E1}',
  'Sonstige Betriebskosten': '\u{1F4CB}',
};

const FORMAL_LABELS: Record<string, string> = {
  '_total': de.results.totalSummary,
  '_deadline': 'Abrechnungsfrist',
  '_billingPeriod': 'Abrechnungszeitraum',
};

type StatusConfig = {
  border: string;
  icon: LucideIcon;
  iconColor: string;
  label: string;
  barColor: string;
};

const STATUS_CONFIG: Record<string, StatusConfig> = {
  ok: {
    border: 'border-l-[#34c759]',
    icon: CheckCircle2,
    iconColor: 'text-[#34c759]',
    label: de.results.statusOk,
    barColor: 'bg-[#34c759]',
  },
  warning: {
    border: 'border-l-[#ff9f0a]',
    icon: AlertTriangle,
    iconColor: 'text-[#ff9f0a]',
    label: de.results.statusWarning,
    barColor: 'bg-[#ff9f0a]',
  },
  alert: {
    border: 'border-l-[#ff375f]',
    icon: XCircle,
    iconColor: 'text-[#ff375f]',
    label: de.results.statusAlert,
    barColor: 'bg-[#ff375f]',
  },
};

export function ResultCard({ result }: { result: CheckResult }) {
  const config = STATUS_CONFIG[result.status];
  const Icon = config.icon;
  const emoji = CATEGORY_EMOJI[result.category];
  const isFormal = result.category.startsWith('_');

  return (
    <div className={`bg-[#f5f5f7] rounded-2xl border border-transparent border-l-4 ${config.border} p-5 sm:p-6 transition-all duration-200 hover:bg-white hover:border-[#d2d2d7] hover:border-l-4 hover:${config.border} hover:shadow-md`}>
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
            <h4 className="text-sm font-heading font-semibold text-[#1d1d1f]">
              {FORMAL_LABELS[result.category] ?? result.category}
            </h4>
            <span className={`inline-flex items-center gap-1 text-[11px] font-body font-medium px-2.5 py-1 rounded-full bg-white ${
              result.status === 'ok' ? 'text-[#34c759]' :
              result.status === 'warning' ? 'text-[#ff9f0a]' :
              'text-[#ff375f]'
            }`}>
              <Icon size={11} />
              {config.label}
            </span>
          </div>

          {/* Message */}
          <p className="text-sm text-[#1d1d1f]/70 font-body leading-relaxed">{result.message}</p>

          {/* Details */}
          {result.details && (
            <p className="text-xs text-[#86868b] font-body mt-2 leading-relaxed">{result.details}</p>
          )}

          {/* Benchmark comparison bar */}
          {result.actualPerSqm !== undefined && result.benchmarkPerSqm !== undefined && (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-body">
                <span className="text-[#86868b]">
                  {de.results.yourValue}: <span className="font-semibold text-[#1d1d1f]">{result.actualPerSqm.toFixed(2)}</span> {de.results.perSqmLabel}
                </span>
                <span className="text-[#86868b]">
                  {de.results.nationalAverage}: {result.benchmarkPerSqm.toFixed(2)}
                </span>
              </div>
              {/* Visual comparison bar */}
              <div className="relative h-1.5 bg-[#e5e5ea] rounded-full overflow-hidden">
                <div
                  className={`absolute inset-y-0 left-0 rounded-full ${config.barColor} transition-all duration-700`}
                  style={{
                    width: `${Math.min((result.actualPerSqm / (result.benchmarkPerSqm * 2)) * 100, 100)}%`,
                  }}
                />
                {/* Average marker */}
                <div
                  className="absolute top-0 h-full w-0.5 bg-[#86868b]"
                  style={{ left: '50%' }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#86868b] font-body">
                <span>0</span>
                <span className="text-[#86868b] font-medium">{'\u2190'} Durchschnitt</span>
                <span>{(result.benchmarkPerSqm * 2).toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Legal reference */}
          {result.legalRef && (
            <p className="text-[11px] text-[#86868b] font-body mt-2.5 flex items-center gap-1">
              <span className="inline-block w-1 h-1 rounded-full bg-[#d2d2d7]" />
              {result.legalRef}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
