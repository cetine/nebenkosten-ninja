import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';
import { inputClass } from './fieldStyles';

export type Co2Answer = 'yes' | 'no' | 'unknown';

interface HeatingDetailsFormProps {
  heatingShare: string;
  co2Split: Co2Answer | '';
  onHeatingShareChange: (v: string) => void;
  onCo2SplitChange: (v: Co2Answer) => void;
  errors: ValidationError[];
}


const CO2_OPTIONS: Array<{ value: Co2Answer; label: string }> = [
  { value: 'yes', label: de.form.co2Options.yes },
  { value: 'no', label: de.form.co2Options.no },
  { value: 'unknown', label: de.form.co2Options.unknown },
];

export function HeatingDetailsForm({
  heatingShare, co2Split, onHeatingShareChange, onCo2SplitChange, errors,
}: HeatingDetailsFormProps) {
  const shareError = errors.find(e => e.field === 'heatingConsumptionSharePercent')?.message;

  return (
    <section className="bg-surface border border-line rounded-card p-6 sm:p-8 mb-5 animate-[fadeSlideIn_0.25s_ease-out]">
      <h3 className="font-heading text-lg font-bold text-ink mb-1.5">
        {de.form.heatingDetailsTitle}
      </h3>
      <p className="text-xs text-ink-faint font-body mb-5">{de.form.heatingDetailsHint}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="heating-consumption-share-percent" className="block text-sm font-medium text-ink mb-1.5 font-body">
            {de.form.heatingShare}
          </label>
          <input
            type="number" inputMode="numeric" min="0" max="100" step="1"
            id="heating-consumption-share-percent" name="heating-consumption-share-percent"
            value={heatingShare}
            onChange={e => onHeatingShareChange(e.target.value)} className={inputClass}
          />
          <p className="text-[11px] text-ink-faint mt-1.5 font-body">{de.form.heatingShareHint}</p>
          {shareError && (
            <p className="text-alert text-xs mt-1.5 font-body">{shareError}</p>
          )}
        </div>
        <div>
          <span className="block text-sm font-medium text-ink mb-1.5 font-body">
            {de.form.co2Question}
          </span>
          <div className="flex gap-2" role="radiogroup" aria-label={de.form.co2Question}>
            {CO2_OPTIONS.map(opt => (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={co2Split === opt.value}
                onClick={() => onCo2SplitChange(opt.value)}
                className={`flex-1 px-3 py-3 rounded-input border text-sm font-body whitespace-nowrap transition-[border-color,background-color] duration-150 cursor-pointer ${
                  co2Split === opt.value
                    ? 'bg-green border-green text-white font-semibold'
                    : 'bg-paper border-line-strong text-ink hover:border-ink-faint'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
