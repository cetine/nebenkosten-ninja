import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';
import { BENCHMARKS } from '../engine/benchmarks';
import { Plus, X } from 'lucide-react';

export type FormPosition = {
  id: string;
  category: string;
  customLabel: string;
  amount: string;
  enabled: boolean;
};

type Props = {
  positions: FormPosition[];
  onToggle: (id: string) => void;
  onAmountChange: (id: string, amount: string) => void;
  onCustomLabelChange: (id: string, label: string) => void;
  onAddCustom: () => void;
  onRemoveCustom: (id: string) => void;
  errors: ValidationError[];
};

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

function fieldError(errors: ValidationError[], field: string) {
  return errors.find(e => e.field === field)?.message;
}

const inputClass = "w-full bg-stone-50 border border-stone-200 rounded-lg px-3 py-2 text-sm font-body text-stone-800 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-600 transition-all duration-150";

export function CostForm({
  positions, onToggle, onAmountChange, onCustomLabelChange, onAddCustom, onRemoveCustom, errors,
}: Props) {
  const standardPositions = positions.filter(p => p.category !== '_custom');
  const customPositions = positions.filter(p => p.category === '_custom');

  return (
    <div className="bg-white rounded-2xl border border-stone-200/80 p-6 sm:p-7 mb-5 shadow-sm">
      <h3 className="font-heading text-lg font-bold text-stone-900 mb-1.5">
        {de.form.positionsTitle}
      </h3>
      <p className="text-sm text-stone-400 font-body mb-5">
        Waehlen Sie die Positionen aus Ihrer Abrechnung
      </p>

      {fieldError(errors, 'positions') && (
        <p className="text-red-600 text-sm mb-4 font-body">{fieldError(errors, 'positions')}</p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {standardPositions.map((pos) => {
          const emoji = CATEGORY_EMOJI[pos.category] || '\u{2754}';
          const benchmark = BENCHMARKS.find(b => b.category === pos.category);
          return (
            <div key={pos.id} className="flex flex-col">
              <button
                type="button"
                onClick={() => onToggle(pos.id)}
                className={`cursor-pointer flex flex-col items-center gap-1.5 p-4 rounded-xl border-2 transition-all duration-200 text-center min-h-[110px] justify-center ${
                  pos.enabled
                    ? 'border-teal-600 bg-teal-50/50 shadow-sm shadow-teal-600/10 scale-[1.02]'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/50'
                }`}
              >
                <span className={`text-2xl leading-none transition-transform duration-200 ${pos.enabled ? 'scale-110' : ''}`} role="img" aria-hidden="true">
                  {emoji}
                </span>
                <span className={`text-xs font-body font-medium leading-tight mt-1 ${
                  pos.enabled ? 'text-teal-800' : 'text-stone-600'
                }`}>
                  {pos.category}
                </span>
                {benchmark?.legalRef && (
                  <span className="text-[10px] text-stone-400 leading-tight">{benchmark.legalRef}</span>
                )}
              </button>
              {pos.enabled && (
                <div className="mt-2 px-1 animate-[fadeSlideIn_0.2s_ease-out]">
                  <div className="relative">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder={de.form.amount}
                      value={pos.amount}
                      onChange={e => onAmountChange(pos.id, e.target.value)}
                      aria-label={`${pos.category} ${de.form.amount}`}
                      className={inputClass}
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400 pointer-events-none font-body">EUR</span>
                  </div>
                  {fieldError(errors, `position.${pos.id}.amount`) && (
                    <p className="text-red-600 text-xs mt-1 font-body">{fieldError(errors, `position.${pos.id}.amount`)}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Custom positions */}
      {customPositions.length > 0 && (
        <div className="mt-6 pt-5 border-t border-stone-100 space-y-3">
          <p className="text-xs text-stone-400 font-body font-medium uppercase tracking-wider mb-3">Weitere Positionen</p>
          {customPositions.map((pos) => (
            <div key={pos.id} className="group flex items-start gap-2 bg-stone-50/50 rounded-xl p-3 border border-stone-100">
              <div className="flex-1 grid grid-cols-2 gap-2">
                <input type="text" placeholder={de.form.customLabel} value={pos.customLabel}
                  onChange={e => onCustomLabelChange(pos.id, e.target.value)}
                  aria-label={de.form.customLabel} className={inputClass} />
                <div className="relative">
                  <input type="number" min="0" step="0.01" placeholder={de.form.amount}
                    value={pos.amount} onChange={e => onAmountChange(pos.id, e.target.value)}
                    aria-label={`${pos.customLabel || 'Andere Position'} ${de.form.amount}`}
                    className={inputClass} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-stone-400 pointer-events-none font-body">EUR</span>
                </div>
              </div>
              <button type="button" onClick={() => onRemoveCustom(pos.id)}
                className="mt-2 text-stone-300 hover:text-red-500 transition-colors cursor-pointer" aria-label="Entfernen">
                <X size={16} />
              </button>
              {fieldError(errors, `position.${pos.id}.amount`) && (
                <p className="text-red-600 text-xs col-span-2 font-body">{fieldError(errors, `position.${pos.id}.amount`)}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <button type="button" onClick={onAddCustom}
        className="mt-5 flex items-center gap-1.5 text-sm text-teal-700 hover:text-teal-800 font-heading font-semibold cursor-pointer transition-colors">
        <Plus size={15} />
        {de.form.addCustomPosition}
      </button>
    </div>
  );
}
