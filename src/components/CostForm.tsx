import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';
import { BENCHMARKS } from '../engine/benchmarks';
import { Plus, X } from 'lucide-react';
import { CategoryIcon } from './categoryIcons';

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

function fieldError(errors: ValidationError[], field: string) {
  return errors.find(e => e.field === field)?.message;
}

const inputClass = "w-full bg-white border border-[#e4e8e5] rounded-xl px-4 py-3 text-sm font-body text-[#14181a] placeholder:text-[#7c8387] focus:outline-none focus:ring-2 focus:ring-[#0c7a46]/30 focus:border-[#0c7a46] transition-all duration-150";

export function CostForm({
  positions, onToggle, onAmountChange, onCustomLabelChange, onAddCustom, onRemoveCustom, errors,
}: Props) {
  const standardPositions = positions.filter(p => p.category !== '_custom');
  const customPositions = positions.filter(p => p.category === '_custom');

  return (
    <div className="bg-[#eef1ef] rounded-3xl p-8 sm:p-10 mb-6">
      <h3 className="font-heading text-lg font-semibold text-[#14181a] mb-1.5">
        {de.form.positionsTitle}
      </h3>
      <p className="text-sm text-[#7c8387] font-body mb-5">
        Waehlen Sie die Positionen aus Ihrer Abrechnung
      </p>

      {fieldError(errors, 'positions') && (
        <p className="text-red-600 text-sm mb-4 font-body">{fieldError(errors, 'positions')}</p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {standardPositions.map((pos) => {
          const benchmark = BENCHMARKS.find(b => b.category === pos.category);
          return (
            <div key={pos.id} className="flex flex-col">
              <button
                type="button"
                onClick={() => onToggle(pos.id)}
                className={`cursor-pointer flex flex-col items-center gap-1.5 p-4 rounded-2xl border transition-all duration-200 text-center min-h-[110px] justify-center ${
                  pos.enabled
                    ? 'border-[#0c7a46] bg-[#0c7a46]/5 shadow-sm scale-[1.02]'
                    : 'border-[#e4e8e5] bg-white hover:border-[#7c8387] hover:shadow-sm'
                }`}
              >
                <CategoryIcon
                  category={pos.category}
                  size={22}
                  strokeWidth={1.8}
                  className={pos.enabled ? 'text-[#0c7a46]' : 'text-[#7c8387]'}
                  aria-hidden="true"
                />
                <span className={`text-xs font-body font-medium leading-tight mt-1 ${
                  pos.enabled ? 'text-[#0c7a46]' : 'text-[#14181a]'
                }`}>
                  {pos.category}
                </span>
                {benchmark?.legalRef && (
                  <span className="text-[10px] text-[#7c8387] leading-tight">{benchmark.legalRef}</span>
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
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#7c8387] pointer-events-none font-body">EUR</span>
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
        <div className="mt-6 pt-5 border-t border-[#e4e8e5]/40 space-y-3">
          <p className="text-xs text-[#7c8387] font-body font-medium uppercase tracking-wider mb-3">Weitere Positionen</p>
          {customPositions.map((pos) => (
            <div key={pos.id} className="group flex items-start gap-2 bg-white rounded-2xl p-4 border border-[#e4e8e5]">
              <div className="flex-1 grid grid-cols-2 gap-2">
                <input type="text" placeholder={de.form.customLabel} value={pos.customLabel}
                  onChange={e => onCustomLabelChange(pos.id, e.target.value)}
                  aria-label={de.form.customLabel} className={inputClass} />
                <div className="relative">
                  <input type="number" min="0" step="0.01" placeholder={de.form.amount}
                    value={pos.amount} onChange={e => onAmountChange(pos.id, e.target.value)}
                    aria-label={`${pos.customLabel || 'Andere Position'} ${de.form.amount}`}
                    className={inputClass} />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#7c8387] pointer-events-none font-body">EUR</span>
                </div>
              </div>
              <button type="button" onClick={() => onRemoveCustom(pos.id)}
                className="mt-2 text-[#e4e8e5] hover:text-[#cf4b52] transition-colors cursor-pointer" aria-label="Entfernen">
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
        className="mt-5 flex items-center gap-1.5 text-sm text-[#0c7a46] hover:text-[#06452a] font-heading font-semibold cursor-pointer transition-colors">
        <Plus size={15} />
        {de.form.addCustomPosition}
      </button>
    </div>
  );
}
