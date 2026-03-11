import { BENCHMARKS } from '../engine/benchmarks';
import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';
import {
  Flame, Droplets, Waves, Landmark, Trash2, SprayCan,
  TreePine, ArrowUpDown, Snowflake, Lightbulb, Wind,
  Shield, Wrench, Tv, CircleDot, Plus, X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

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

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  'Heizkosten': Flame,
  'Warmwasser': Droplets,
  'Wasser/Abwasser': Waves,
  'Grundsteuer': Landmark,
  'Muellabfuhr': Trash2,
  'Gebaeudereinigung': SprayCan,
  'Gartenpflege': TreePine,
  'Aufzug': ArrowUpDown,
  'Strassenreinigung': Snowflake,
  'Beleuchtung (Allgemeinflaechen)': Lightbulb,
  'Schornsteinfeger': Wind,
  'Versicherungen': Shield,
  'Hausmeister': Wrench,
  'Gemeinschaftsantenne/Kabel': Tv,
  'Sonstige Betriebskosten': CircleDot,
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
      <h3 className="font-heading text-lg font-bold text-stone-900 mb-2">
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
          const Icon = CATEGORY_ICONS[pos.category] || CircleDot;
          const benchmark = BENCHMARKS.find(b => b.category === pos.category);
          return (
            <div key={pos.id} className="flex flex-col">
              <button
                type="button"
                onClick={() => onToggle(pos.id)}
                className={`cursor-pointer flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200 text-center min-h-[100px] justify-center ${
                  pos.enabled
                    ? 'border-teal-600 bg-teal-50/60 shadow-sm'
                    : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50'
                }`}
              >
                <Icon
                  size={22}
                  className={pos.enabled ? 'text-teal-700' : 'text-stone-400'}
                  strokeWidth={1.8}
                />
                <span className={`text-xs font-body font-medium leading-tight ${
                  pos.enabled ? 'text-teal-800' : 'text-stone-500'
                }`}>
                  {pos.category}
                </span>
                {benchmark?.legalRef && (
                  <span className="text-[10px] text-stone-400 leading-tight">{benchmark.legalRef}</span>
                )}
              </button>
              {pos.enabled && (
                <div className="mt-2 px-1">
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
                  {fieldError(errors, `position.${pos.id}.amount`) && (
                    <p className="text-red-600 text-xs mt-1 font-body">{fieldError(errors, `position.${pos.id}.amount`)}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {customPositions.length > 0 && (
        <div className="mt-6 pt-5 border-t border-stone-100 space-y-3">
          {customPositions.map((pos) => (
            <div key={pos.id} className="flex items-start gap-2">
              <div className="flex-1 grid grid-cols-2 gap-2">
                <input type="text" placeholder={de.form.customLabel} value={pos.customLabel}
                  onChange={e => onCustomLabelChange(pos.id, e.target.value)}
                  aria-label={de.form.customLabel} className={inputClass} />
                <input type="number" min="0" step="0.01" placeholder={de.form.amount}
                  value={pos.amount} onChange={e => onAmountChange(pos.id, e.target.value)}
                  aria-label={`${pos.customLabel || 'Andere Position'} ${de.form.amount}`}
                  className={inputClass} />
              </div>
              <button type="button" onClick={() => onRemoveCustom(pos.id)}
                className="mt-2 text-stone-400 hover:text-red-500 transition-colors cursor-pointer" aria-label="Entfernen">
                <X size={16} />
              </button>
              {fieldError(errors, `position.${pos.id}.amount`) && (
                <p className="text-red-600 text-xs col-span-2">{fieldError(errors, `position.${pos.id}.amount`)}</p>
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
