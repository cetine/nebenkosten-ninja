import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';
import { Plus, X, Check } from 'lucide-react';
import { CategoryIcon } from './categoryIcons';
import { inputClass } from './fieldStyles';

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

const microLabelClass = "block font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint mb-1";

export function CostForm({
  positions, onToggle, onAmountChange, onCustomLabelChange, onAddCustom, onRemoveCustom, errors,
}: Props) {
  const standardPositions = positions.filter(p => p.category !== '_custom');
  const customPositions = positions.filter(p => p.category === '_custom');

  return (
    <section className="bg-surface border border-line rounded-card p-6 sm:p-8 mb-5">
      <h3 className="font-heading text-lg font-bold text-ink mb-1.5">
        {de.form.positionsTitle}
      </h3>
      <p className="text-sm text-ink-faint font-body mb-5">
        Wähle die Positionen aus deiner Abrechnung
      </p>

      {fieldError(errors, 'positions') && (
        <p className="text-alert text-sm mb-4 font-body">{fieldError(errors, 'positions')}</p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-3 gap-y-3">
        {standardPositions.map((pos) => (
          <div key={pos.id} className="flex flex-col">
            <button
              type="button"
              onClick={() => onToggle(pos.id)}
              aria-pressed={pos.enabled}
              className={`cursor-pointer flex items-center gap-2.5 px-3.5 py-3 rounded-input border text-left transition-[border-color,background-color] duration-150 ${
                pos.enabled
                  ? 'border-green bg-green/5'
                  : 'border-line-strong bg-paper hover:border-ink-faint'
              }`}
            >
              <CategoryIcon
                category={pos.category}
                size={16}
                strokeWidth={1.8}
                className={`flex-shrink-0 ${pos.enabled ? 'text-green' : 'text-ink-faint'}`}
                aria-hidden="true"
              />
              <span
                id={`position-${pos.id}-name`}
                className={`flex-1 text-[13px] font-body leading-tight ${
                  pos.enabled ? 'text-ink font-semibold' : 'text-ink font-medium'
                }`}
              >
                {pos.category}
              </span>
              {pos.enabled && <Check size={14} strokeWidth={2.5} className="text-green flex-shrink-0" aria-hidden="true" />}
            </button>
            {pos.enabled && (
              <div className="mt-2 animate-[fadeSlideIn_0.2s_ease-out]">
                <div className="relative">
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    id={`position-${pos.id}-amount`}
                    name={`position-${pos.id}-amount`}
                    placeholder={de.form.amount}
                    value={pos.amount}
                    onChange={e => onAmountChange(pos.id, e.target.value)}
                    aria-labelledby={`position-${pos.id}-name`}
                    className={inputClass}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-ink-faint pointer-events-none">EUR</span>
                </div>
                {fieldError(errors, `position.${pos.id}.amount`) && (
                  <p className="text-alert text-xs mt-1 font-body">{fieldError(errors, `position.${pos.id}.amount`)}</p>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Eigene Positionen */}
      {customPositions.length > 0 && (
        <div className="mt-6 pt-5 border-t border-line space-y-3">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint mb-3">Weitere Positionen</p>
          {customPositions.map((pos) => {
            const labelInputId = `position-${pos.id}-custom-label`;
            const amountInputId = `position-${pos.id}-amount`;
            const amountError = fieldError(errors, `position.${pos.id}.amount`);
            return (
              <div key={pos.id} className="flex items-start gap-2 bg-paper rounded-input p-3.5 border border-line-strong">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-2 gap-y-2">
                  <div>
                    <label htmlFor={labelInputId} className={microLabelClass}>{de.form.customLabel}</label>
                    <input type="text" id={labelInputId} name={labelInputId}
                      placeholder={de.form.customLabel} value={pos.customLabel}
                      onChange={e => onCustomLabelChange(pos.id, e.target.value)}
                      className={inputClass} />
                  </div>
                  <div>
                    <label htmlFor={amountInputId} className={microLabelClass}>{de.form.amount}</label>
                    <div className="relative">
                      <input type="number" inputMode="decimal" min="0" step="0.01"
                        id={amountInputId} name={amountInputId} placeholder={de.form.amount}
                        value={pos.amount} onChange={e => onAmountChange(pos.id, e.target.value)}
                        className={inputClass} />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] text-ink-faint pointer-events-none">EUR</span>
                    </div>
                  </div>
                  {amountError && (
                    <p className="text-alert text-xs sm:col-span-2 font-body">{amountError}</p>
                  )}
                </div>
                <button type="button" onClick={() => onRemoveCustom(pos.id)}
                  className="mt-6 p-2 text-ink-faint hover:text-alert transition-colors duration-150 cursor-pointer" aria-label="Entfernen">
                  <X size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <button type="button" onClick={onAddCustom}
        className="mt-3 py-2 flex items-center gap-1.5 text-sm text-green hover:text-green-deep font-body font-semibold cursor-pointer transition-colors duration-150">
        <Plus size={15} aria-hidden="true" />
        {de.form.addCustomPosition}
      </button>
    </section>
  );
}
