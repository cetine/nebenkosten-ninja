import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';
import { Flame, Percent } from 'lucide-react';

export type Co2Answer = 'yes' | 'no' | 'unknown';

interface HeatingDetailsFormProps {
  heatingShare: string;
  co2Split: Co2Answer | '';
  onHeatingShareChange: (v: string) => void;
  onCo2SplitChange: (v: Co2Answer) => void;
  errors: ValidationError[];
}

const inputClass = "w-full bg-white border border-[#ddd9cd] rounded-xl px-4 py-3 text-sm font-body text-[#1d1d1f] placeholder:text-[#75736c] focus:outline-none focus:ring-2 focus:ring-[#0d7a4f]/30 focus:border-[#0d7a4f] transition-all duration-150";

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
    <div className="bg-[#f1efe9] rounded-3xl p-8 sm:p-10 mb-6 animate-[fadeSlideIn_0.25s_ease-out]">
      <h3 className="font-heading text-lg font-semibold text-[#1d1d1f] mb-1.5 flex items-center gap-2.5">
        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#0d7a4f]/10 text-[#0d7a4f]">
          <Flame size={15} />
        </div>
        {de.form.heatingDetailsTitle}
      </h3>
      <p className="text-xs text-[#75736c] font-body mb-5">{de.form.heatingDetailsHint}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-[#1d1d1f] mb-1.5 font-body">
            <Percent size={13} className="text-[#75736c]" />
            {de.form.heatingShare}
          </label>
          <input
            type="number" min="0" max="100" step="1" value={heatingShare}
            onChange={e => onHeatingShareChange(e.target.value)} className={inputClass}
          />
          <p className="text-[11px] text-[#75736c] mt-1.5 font-body">{de.form.heatingShareHint}</p>
          {shareError && (
            <p className="text-red-600 text-xs mt-1.5 font-body">{shareError}</p>
          )}
        </div>
        <div>
          <span className="flex items-center gap-1.5 text-sm font-medium text-[#1d1d1f] mb-1.5 font-body">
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
                className={`flex-1 px-3 py-3 rounded-xl border text-sm font-body transition-all duration-150 cursor-pointer ${
                  co2Split === opt.value
                    ? 'bg-[#0d7a4f] border-[#0d7a4f] text-white font-semibold'
                    : 'bg-white border-[#ddd9cd] text-[#1d1d1f] hover:border-[#0d7a4f]/50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
