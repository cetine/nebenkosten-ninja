import type { CheckResult } from '../engine/types';
import { ResultCard } from './ResultCard';
import { de } from '../i18n/de';
import { TOTAL_AVG_PER_SQM } from '../engine/benchmarks';
import { RotateCcw } from 'lucide-react';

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

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 120" className="w-56 sm:w-64">
        <defs>
          <linearGradient id="gauge-grad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="50%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
        </defs>
        {/* Background arc */}
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#e7e5e4" strokeWidth="12" strokeLinecap="round" />
        {/* Colored arc */}
        <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="url(#gauge-grad)" strokeWidth="12" strokeLinecap="round" />
        {/* Average marker */}
        <line
          x1="100" y1="100"
          x2={100 + 72 * Math.cos((avgAngle * Math.PI) / 180)}
          y2={100 + 72 * Math.sin((avgAngle * Math.PI) / 180)}
          stroke="#a8a29e" strokeWidth="2" strokeDasharray="3 3"
        />
        <text
          x={100 + 62 * Math.cos((avgAngle * Math.PI) / 180)}
          y={100 + 62 * Math.sin((avgAngle * Math.PI) / 180) - 4}
          textAnchor="middle" fontSize="8" fill="#a8a29e" fontFamily="Source Sans 3, sans-serif"
        >
          {average.toFixed(2)}
        </text>
        {/* Needle */}
        <line
          x1="100" y1="100"
          x2={100 + 65 * Math.cos((angle * Math.PI) / 180)}
          y2={100 + 65 * Math.sin((angle * Math.PI) / 180)}
          stroke={valueColor} strokeWidth="3" strokeLinecap="round"
        />
        <circle cx="100" cy="100" r="4" fill={valueColor} />
        {/* Value text */}
        <text x="100" y="92" textAnchor="middle" fontSize="22" fontWeight="700" fill={valueColor} fontFamily="Outfit, sans-serif">
          {value.toFixed(2)}
        </text>
        <text x="100" y="106" textAnchor="middle" fontSize="9" fill="#78716c" fontFamily="Source Sans 3, sans-serif">
          {de.results.perSqmLabel}
        </text>
      </svg>
    </div>
  );
}

export function ResultsDashboard({ results, billingPeriodMonths, onReset }: Props) {
  const totalResult = results.find(r => r.category === '_total');
  const positionResults = results.filter(r => r.category !== '_total' && r.category !== '_billingPeriod');
  const formalResults = results.filter(r => r.category === '_billingPeriod');

  const alerts = results.filter(r => r.status === 'alert').length;
  const warnings = results.filter(r => r.status === 'warning').length;

  return (
    <div>
      <h2 className="font-heading text-2xl font-bold text-stone-900 mb-6">{de.results.title}</h2>

      {billingPeriodMonths < 12 && (
        <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 mb-5 text-sm text-sky-800 font-body">
          {de.results.annualizedNote.replace('{months}', String(billingPeriodMonths))}
        </div>
      )}

      {/* Summary strip */}
      <div className="flex items-center gap-3 mb-6">
        {alerts > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-50 text-red-700 text-sm font-heading font-semibold">
            {de.results.alertCount.replace('{count}', String(alerts))}
          </span>
        )}
        {warnings > 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-sm font-heading font-semibold">
            {de.results.warningCount.replace('{count}', String(warnings))}
          </span>
        )}
        {alerts === 0 && warnings === 0 && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-sm font-heading font-semibold">
            {de.results.noIssues}
          </span>
        )}
      </div>

      {/* Gauge */}
      {totalResult && totalResult.actualPerSqm !== undefined && (
        <div className="bg-white rounded-2xl border border-stone-200/80 p-6 mb-5 shadow-sm">
          <h3 className="font-heading text-base font-bold text-stone-800 text-center mb-4">{de.results.totalSummary}</h3>
          <Gauge value={totalResult.actualPerSqm} average={TOTAL_AVG_PER_SQM} />
          <p className="text-sm text-stone-500 font-body text-center mt-3">{totalResult.message}</p>
        </div>
      )}

      {/* Formal checks */}
      {formalResults.length > 0 && (
        <div className="space-y-3 mb-5">
          {formalResults.map((r, i) => <ResultCard key={i} result={r} />)}
        </div>
      )}

      {/* Position results */}
      {positionResults.length > 0 && (
        <div className="space-y-3 mb-5">
          {positionResults.map((r, i) => <ResultCard key={i} result={r} />)}
        </div>
      )}

      <button
        onClick={onReset}
        className="flex items-center gap-2 mx-auto mt-8 px-6 py-3 rounded-xl bg-stone-100 text-stone-600 font-heading font-semibold text-sm hover:bg-stone-200 transition-colors cursor-pointer"
      >
        <RotateCcw size={15} />
        {de.form.resetButton}
      </button>
    </div>
  );
}
