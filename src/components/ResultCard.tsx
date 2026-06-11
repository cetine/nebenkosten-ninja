import type { CheckResult } from '../engine/types';
import { de } from '../i18n/de';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { CategoryIcon } from './categoryIcons';

export const FORMAL_LABELS: Record<string, string> = {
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
    border: 'border-l-[#2e9e5b]',
    icon: CheckCircle2,
    iconColor: 'text-[#2e9e5b]',
    label: de.results.statusOk,
    barColor: 'bg-[#2e9e5b]',
  },
  warning: {
    border: 'border-l-[#d98b1f]',
    icon: AlertTriangle,
    iconColor: 'text-[#d98b1f]',
    label: de.results.statusWarning,
    barColor: 'bg-[#d98b1f]',
  },
  alert: {
    border: 'border-l-[#c23b4b]',
    icon: XCircle,
    iconColor: 'text-[#c23b4b]',
    label: de.results.statusAlert,
    barColor: 'bg-[#c23b4b]',
  },
};

export function ResultCard({ result }: { result: CheckResult }) {
  const config = STATUS_CONFIG[result.status];
  const Icon = config.icon;
  const isFormal = result.category.startsWith('_');

  return (
    <div className={`bg-[#f1efe9] rounded-2xl border border-transparent border-l-4 ${config.border} p-5 sm:p-6 transition-all duration-200 hover:bg-white hover:border-[#ddd9cd] hover:border-l-4 hover:${config.border} hover:shadow-md`}>
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {!isFormal ? (
            <CategoryIcon category={result.category} size={20} strokeWidth={1.8} className="text-[#1d1d1f]/60" aria-hidden="true" />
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
              result.status === 'ok' ? 'text-[#2e9e5b]' :
              result.status === 'warning' ? 'text-[#d98b1f]' :
              'text-[#c23b4b]'
            }`}>
              <Icon size={11} />
              {config.label}
            </span>
          </div>

          {/* Message */}
          <p className="text-sm text-[#1d1d1f]/70 font-body leading-relaxed">{result.message}</p>

          {/* Details */}
          {result.details && (
            <p className="text-xs text-[#75736c] font-body mt-2 leading-relaxed">{result.details}</p>
          )}

          {/* Benchmark comparison bar */}
          {result.actualPerSqm !== undefined && result.benchmarkPerSqm !== undefined && (
            <div className="mt-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-body">
                <span className="text-[#75736c]">
                  {de.results.yourValue}: <span className="font-semibold text-[#1d1d1f]">{result.actualPerSqm.toFixed(2)}</span> {de.results.perSqmLabel}
                </span>
                <span className="text-[#75736c]">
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
                  className="absolute top-0 h-full w-0.5 bg-[#75736c]"
                  style={{ left: '50%' }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#75736c] font-body">
                <span>0</span>
                <span className="text-[#75736c] font-medium">{'\u2190'} Durchschnitt</span>
                <span>{(result.benchmarkPerSqm * 2).toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Legal reference */}
          {result.legalRef && (
            <p className="text-[11px] text-[#75736c] font-body mt-2.5 flex items-center gap-1">
              <span className="inline-block w-1 h-1 rounded-full bg-[#ddd9cd]" />
              {result.legalRef}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
