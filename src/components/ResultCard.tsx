import type { CheckResult } from '../engine/types';
import { de } from '../i18n/de';
import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const STATUS_CONFIG: Record<string, { border: string; bg: string; icon: LucideIcon; iconColor: string; label: string }> = {
  ok: { border: 'border-l-emerald-500', bg: 'bg-white', icon: CheckCircle2, iconColor: 'text-emerald-500', label: de.results.statusOk },
  warning: { border: 'border-l-amber-500', bg: 'bg-white', icon: AlertTriangle, iconColor: 'text-amber-500', label: de.results.statusWarning },
  alert: { border: 'border-l-red-500', bg: 'bg-white', icon: XCircle, iconColor: 'text-red-500', label: de.results.statusAlert },
};

export function ResultCard({ result }: { result: CheckResult }) {
  const config = STATUS_CONFIG[result.status];
  const Icon = config.icon;

  return (
    <div className={`${config.bg} rounded-xl border border-stone-200/80 border-l-4 ${config.border} p-4 sm:p-5 shadow-sm`}>
      <div className="flex items-start gap-3">
        <Icon size={18} className={`mt-0.5 flex-shrink-0 ${config.iconColor}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h4 className="text-sm font-heading font-bold text-stone-800">
              {result.category === '_total' ? de.results.totalSummary : result.category}
            </h4>
            <span className={`text-xs font-body px-2 py-0.5 rounded-full ${
              result.status === 'ok' ? 'bg-emerald-50 text-emerald-700' :
              result.status === 'warning' ? 'bg-amber-50 text-amber-700' :
              'bg-red-50 text-red-700'
            }`}>{config.label}</span>
          </div>
          <p className="text-sm text-stone-600 font-body leading-relaxed">{result.message}</p>
          {result.details && (
            <p className="text-xs text-stone-400 font-body mt-1.5 leading-relaxed">{result.details}</p>
          )}
          {result.actualPerSqm !== undefined && result.benchmarkPerSqm !== undefined && (
            <div className="flex gap-4 mt-3 text-xs font-body">
              <span className="text-stone-500">
                <span className="font-semibold text-stone-700">{result.actualPerSqm.toFixed(2)}</span> {de.results.perSqmLabel}
              </span>
              <span className="text-stone-400">
                {de.results.nationalAverage}: {result.benchmarkPerSqm.toFixed(2)}
              </span>
            </div>
          )}
          {result.legalRef && (
            <p className="text-[11px] text-stone-400 font-body mt-2">{result.legalRef}</p>
          )}
        </div>
      </div>
    </div>
  );
}
