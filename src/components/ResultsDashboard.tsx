import type { CheckResult } from '../engine/types';
import { ResultCard } from './ResultCard';
import { de } from '../i18n/de';
import { TOTAL_AVG_PER_SQM } from '../engine/benchmarks';
import { RotateCcw, AlertTriangle, XCircle, CheckCircle2 } from 'lucide-react';

type Props = {
  results: CheckResult[];
  billingPeriodMonths: number;
  onReset: () => void;
};

function Gauge({ value, average }: { value: number; average: number }) {
  const maxVal = average * 2.5;
  const clampedValue = Math.min(value, maxVal);
  const ratio = clampedValue / maxVal;
  const angle = -90 + ratio * 180;
  const avgRatio = average / maxVal;
  const avgAngle = -90 + avgRatio * 180;

  const status = value <= average * 1.3 ? 'ok' : value <= average * 1.7 ? 'warning' : 'alert';
  const valueColor = status === 'ok' ? '#059669' : status === 'warning' ? '#d97706' : '#dc2626';
  const statusLabel = status === 'ok' ? de.results.statusOk : status === 'warning' ? de.results.statusWarning : de.results.statusAlert;

  // Arc calculation helpers
  const cx = 100, cy = 105, r = 78;
  const arcStart = { x: cx + r * Math.cos(Math.PI), y: cy + r * Math.sin(Math.PI) };
  const arcEnd = { x: cx + r * Math.cos(0), y: cy + r * Math.sin(0) };

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 135" className="w-60 sm:w-72">
        <defs>
          <linearGradient id="gauge-arc" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="40%" stopColor="#059669" />
            <stop offset="60%" stopColor="#d97706" />
            <stop offset="80%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
          <filter id="needle-shadow" x="-4" y="-4" width="8" height="8">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor={valueColor} floodOpacity="0.3" />
          </filter>
        </defs>

        {/* Background track */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${r} ${r} 0 0 1 ${arcEnd.x} ${arcEnd.y}`}
          fill="none" stroke="#e7e5e4" strokeWidth="14" strokeLinecap="round"
        />

        {/* Colored arc */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${r} ${r} 0 0 1 ${arcEnd.x} ${arcEnd.y}`}
          fill="none" stroke="url(#gauge-arc)" strokeWidth="14" strokeLinecap="round"
          className="animate-[gauge-fill_1s_ease-out_forwards]"
        />

        {/* Tick marks at warning and alert thresholds */}
        {[1.3, 1.7].map((mult) => {
          const tickRatio = (average * mult) / maxVal;
          const tickAngle = (-90 + tickRatio * 180) * Math.PI / 180;
          const innerR = r - 10;
          const outerR = r + 10;
          return (
            <line
              key={mult}
              x1={cx + innerR * Math.cos(tickAngle)}
              y1={cy + innerR * Math.sin(tickAngle)}
              x2={cx + outerR * Math.cos(tickAngle)}
              y2={cy + outerR * Math.sin(tickAngle)}
              stroke="#d6d3d1" strokeWidth="1.5"
            />
          );
        })}

        {/* Average dashed line */}
        <line
          x1={cx} y1={cy}
          x2={cx + 68 * Math.cos((avgAngle * Math.PI) / 180)}
          y2={cy + 68 * Math.sin((avgAngle * Math.PI) / 180)}
          stroke="#a8a29e" strokeWidth="1.5" strokeDasharray="4 3"
        />
        <text
          x={cx + 56 * Math.cos((avgAngle * Math.PI) / 180)}
          y={cy + 56 * Math.sin((avgAngle * Math.PI) / 180) - 5}
          textAnchor="middle" fontSize="7" fill="#a8a29e" fontFamily="Source Sans 3, sans-serif"
        >
          \u00D8 {average.toFixed(2)}
        </text>

        {/* Needle */}
        <line
          x1={cx} y1={cy}
          x2={cx + 62 * Math.cos((angle * Math.PI) / 180)}
          y2={cy + 62 * Math.sin((angle * Math.PI) / 180)}
          stroke={valueColor} strokeWidth="3" strokeLinecap="round"
          filter="url(#needle-shadow)"
        />
        <circle cx={cx} cy={cy} r="5" fill={valueColor} />
        <circle cx={cx} cy={cy} r="2.5" fill="white" />

        {/* Value text */}
        <text x={cx} y={cy - 16} textAnchor="middle" fontSize="26" fontWeight="800" fill={valueColor} fontFamily="Outfit, sans-serif">
          {value.toFixed(2)}
        </text>
        <text x={cx} y={cy - 3} textAnchor="middle" fontSize="8" fill="#78716c" fontFamily="Source Sans 3, sans-serif">
          {de.results.perSqmLabel}
        </text>

        {/* Scale labels */}
        <text x="18" y={cy + 14} textAnchor="start" fontSize="7" fill="#a8a29e" fontFamily="Source Sans 3, sans-serif">0</text>
        <text x="182" y={cy + 14} textAnchor="end" fontSize="7" fill="#a8a29e" fontFamily="Source Sans 3, sans-serif">{maxVal.toFixed(1)}</text>
      </svg>

      {/* Status badge below gauge */}
      <div className={`-mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-heading font-semibold ${
        status === 'ok' ? 'bg-emerald-100 text-emerald-700' :
        status === 'warning' ? 'bg-amber-100 text-amber-700' :
        'bg-red-100 text-red-700'
      }`}>
        {status === 'ok' && <CheckCircle2 size={12} />}
        {status === 'warning' && <AlertTriangle size={12} />}
        {status === 'alert' && <XCircle size={12} />}
        {statusLabel}
      </div>
    </div>
  );
}

export function ResultsDashboard({ results, billingPeriodMonths, onReset }: Props) {
  const totalResult = results.find(r => r.category === '_total');
  const positionResults = results.filter(r => r.category !== '_total' && r.category !== '_billingPeriod' && r.category !== '_missingCategories');
  const formalResults = results.filter(r => r.category === '_billingPeriod');
  const infoResults = results.filter(r => r.category === '_missingCategories');

  const alerts = results.filter(r => r.status === 'alert').length;
  const warnings = results.filter(r => r.status === 'warning').length;

  return (
    <div className="animate-[fadeSlideIn_0.3s_ease-out]">
      {/* Title */}
      <h2 className="font-heading text-2xl font-bold text-stone-900 mb-5">{de.results.title}</h2>

      {/* Annualized note */}
      {billingPeriodMonths < 12 && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 mb-5 text-sm text-sky-800 font-body flex items-start gap-2">
          <span className="text-base leading-none mt-0.5">{'\u{2139}'}</span>
          {de.results.annualizedNote.replace('{months}', String(billingPeriodMonths))}
        </div>
      )}

      {/* Summary badges */}
      <div className="flex flex-wrap items-center gap-2.5 mb-6">
        {alerts > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm font-heading font-semibold">
            <XCircle size={14} />
            {de.results.alertCount.replace('{count}', String(alerts))}
          </span>
        )}
        {warnings > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-100 text-amber-700 text-sm font-heading font-semibold">
            <AlertTriangle size={14} />
            {de.results.warningCount.replace('{count}', String(warnings))}
          </span>
        )}
        {alerts === 0 && warnings === 0 && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-700 text-sm font-heading font-semibold">
            <CheckCircle2 size={14} />
            {de.results.noIssues}
          </span>
        )}
      </div>

      {/* Gauge card */}
      {totalResult && totalResult.actualPerSqm !== undefined && (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 sm:p-8 mb-6 shadow-sm">
          <h3 className="font-heading text-base font-bold text-stone-800 text-center mb-2">{de.results.totalSummary}</h3>
          <p className="text-xs text-stone-400 font-body text-center mb-4">Nebenkosten pro m{'\u00B2'} / Jahr vs. Bundesdurchschnitt</p>
          <Gauge value={totalResult.actualPerSqm} average={TOTAL_AVG_PER_SQM} />
          <p className="text-sm text-stone-500 font-body text-center mt-4 leading-relaxed">{totalResult.message}</p>
        </div>
      )}

      {/* Formal checks (billing period) */}
      {formalResults.length > 0 && (
        <div className="space-y-3 mb-5">
          {formalResults.map((r, i) => <ResultCard key={`formal-${i}`} result={r} />)}
        </div>
      )}

      {/* Position results - the traffic light cards */}
      {positionResults.length > 0 && (
        <div className="space-y-3 mb-5">
          <h3 className="font-heading text-sm font-bold text-stone-500 uppercase tracking-wider mb-1">Einzelpositionen</h3>
          {positionResults.map((r, i) => <ResultCard key={`pos-${i}`} result={r} />)}
        </div>
      )}

      {/* Info results (missing categories) */}
      {infoResults.length > 0 && (
        <div className="space-y-3 mb-5">
          <h3 className="font-heading text-sm font-bold text-stone-500 uppercase tracking-wider mb-1">Hinweise</h3>
          {infoResults.map((r, i) => <ResultCard key={`info-${i}`} result={r} />)}
        </div>
      )}

      {/* Reset button */}
      <button
        onClick={onReset}
        className="flex items-center gap-2 mx-auto mt-8 px-6 py-3 rounded-xl bg-stone-100 text-stone-600 font-heading font-semibold text-sm hover:bg-stone-200 active:scale-[0.98] transition-all cursor-pointer"
      >
        <RotateCcw size={15} />
        {de.form.resetButton}
      </button>
    </div>
  );
}
