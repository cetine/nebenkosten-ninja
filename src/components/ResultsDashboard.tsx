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
  const valueColor = status === 'ok' ? '#34c759' : status === 'warning' ? '#ff9f0a' : '#ff375f';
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
            <stop offset="0%" stopColor="#34c759" />
            <stop offset="40%" stopColor="#34c759" />
            <stop offset="60%" stopColor="#ff9f0a" />
            <stop offset="80%" stopColor="#ff375f" />
            <stop offset="100%" stopColor="#ff375f" />
          </linearGradient>
          <filter id="needle-shadow" x="-4" y="-4" width="8" height="8">
            <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor={valueColor} floodOpacity="0.3" />
          </filter>
        </defs>

        {/* Background track */}
        <path
          d={`M ${arcStart.x} ${arcStart.y} A ${r} ${r} 0 0 1 ${arcEnd.x} ${arcEnd.y}`}
          fill="none" stroke="#e5e5ea" strokeWidth="14" strokeLinecap="round"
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
              stroke="#d2d2d7" strokeWidth="1.5"
            />
          );
        })}

        {/* Average dashed line */}
        <line
          x1={cx} y1={cy}
          x2={cx + 68 * Math.cos((avgAngle * Math.PI) / 180)}
          y2={cy + 68 * Math.sin((avgAngle * Math.PI) / 180)}
          stroke="#86868b" strokeWidth="1.5" strokeDasharray="4 3"
        />
        <text
          x={cx + 56 * Math.cos((avgAngle * Math.PI) / 180)}
          y={cy + 56 * Math.sin((avgAngle * Math.PI) / 180) - 5}
          textAnchor="middle" fontSize="7" fill="#86868b" fontFamily="Inter, sans-serif"
        >
          {'\u00D8'} {average.toFixed(2)}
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
        <text x={cx} y={cy - 16} textAnchor="middle" fontSize="26" fontWeight="800" fill={valueColor} fontFamily="Inter, sans-serif">
          {value.toFixed(2)}
        </text>
        <text x={cx} y={cy - 3} textAnchor="middle" fontSize="8" fill="#86868b" fontFamily="Inter, sans-serif">
          {de.results.perSqmLabel}
        </text>

        {/* Scale labels */}
        <text x="18" y={cy + 14} textAnchor="start" fontSize="7" fill="#86868b" fontFamily="Inter, sans-serif">0</text>
        <text x="182" y={cy + 14} textAnchor="end" fontSize="7" fill="#86868b" fontFamily="Inter, sans-serif">{maxVal.toFixed(1)}</text>
      </svg>

      {/* Status badge below gauge */}
      <div className={`-mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-heading font-semibold ${
        status === 'ok' ? 'bg-[#34c759]/10 text-[#34c759]' :
        status === 'warning' ? 'bg-[#ff9f0a]/10 text-[#ff9f0a]' :
        'bg-[#ff375f]/10 text-[#ff375f]'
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
      <h2 className="font-heading text-2xl font-semibold text-[#1d1d1f] mb-5">{de.results.title}</h2>

      {/* Annualized note */}
      {billingPeriodMonths < 12 && (
        <div className="bg-[#0071e3]/5 border border-[#0071e3]/20 rounded-2xl p-4 mb-5 text-sm text-[#0071e3] font-body flex items-start gap-2">
          <span className="text-base leading-none mt-0.5">{'\u{2139}'}</span>
          {de.results.annualizedNote.replace('{months}', String(billingPeriodMonths))}
        </div>
      )}

      {/* Summary badges */}
      <div className="flex flex-wrap items-center gap-2.5 mb-6">
        {alerts > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f5f5f7] border border-transparent hover:border-[#d2d2d7] text-[#ff375f] text-sm font-heading font-semibold">
            <XCircle size={14} />
            {de.results.alertCount.replace('{count}', String(alerts))}
          </span>
        )}
        {warnings > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f5f5f7] border border-transparent hover:border-[#d2d2d7] text-[#ff9f0a] text-sm font-heading font-semibold">
            <AlertTriangle size={14} />
            {de.results.warningCount.replace('{count}', String(warnings))}
          </span>
        )}
        {alerts === 0 && warnings === 0 && (
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#f5f5f7] border border-transparent hover:border-[#d2d2d7] text-[#34c759] text-sm font-heading font-semibold">
            <CheckCircle2 size={14} />
            {de.results.noIssues}
          </span>
        )}
      </div>

      {/* Gauge card */}
      {totalResult && totalResult.actualPerSqm !== undefined && (
        <div className="bg-[#f5f5f7] rounded-3xl p-8 sm:p-10 mb-8">
          <h3 className="font-heading text-base font-semibold text-[#1d1d1f] text-center mb-2">{de.results.totalSummary}</h3>
          <p className="text-xs text-[#86868b] font-body text-center mb-4">Nebenkosten pro m{'\u00B2'} / Jahr vs. Bundesdurchschnitt</p>
          <Gauge value={totalResult.actualPerSqm} average={TOTAL_AVG_PER_SQM} />
          <p className="text-sm text-[#86868b] font-body text-center mt-4 leading-relaxed">{totalResult.message}</p>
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
          <h3 className="font-heading text-sm font-bold text-[#86868b] uppercase tracking-wider mb-1">Einzelpositionen</h3>
          {positionResults.map((r, i) => <ResultCard key={`pos-${i}`} result={r} />)}
        </div>
      )}

      {/* Info results (missing categories) */}
      {infoResults.length > 0 && (
        <div className="space-y-3 mb-5">
          <h3 className="font-heading text-sm font-bold text-[#86868b] uppercase tracking-wider mb-1">Hinweise</h3>
          {infoResults.map((r, i) => <ResultCard key={`info-${i}`} result={r} />)}
        </div>
      )}

      {/* Reset button */}
      <button
        onClick={onReset}
        className="flex items-center gap-2 mx-auto mt-8 px-6 py-3 rounded-2xl bg-[#f5f5f7] text-[#1d1d1f] font-heading font-semibold text-sm hover:bg-[#e8e8ed] active:scale-[0.98] transition-all cursor-pointer"
      >
        <RotateCcw size={15} />
        {de.form.resetButton}
      </button>
    </div>
  );
}
