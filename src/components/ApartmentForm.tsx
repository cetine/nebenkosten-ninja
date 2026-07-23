import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';
import { inputClass } from './fieldStyles';

type Props = {
  sizeSqm: string;
  persons: string;
  billingStart: string;
  billingEnd: string;
  receivedDate: string;
  nachzahlung: string;
  onSizeSqmChange: (v: string) => void;
  onPersonsChange: (v: string) => void;
  onBillingStartChange: (v: string) => void;
  onBillingEndChange: (v: string) => void;
  onReceivedDateChange: (v: string) => void;
  onNachzahlungChange: (v: string) => void;
  errors: ValidationError[];
};

function fieldError(errors: ValidationError[], field: string) {
  return errors.find(e => e.field === field)?.message;
}

const labelClass = "block text-sm font-medium text-ink mb-1.5 font-body";

export function ApartmentForm({
  sizeSqm, persons, billingStart, billingEnd, receivedDate, nachzahlung,
  onSizeSqmChange, onPersonsChange, onBillingStartChange, onBillingEndChange,
  onReceivedDateChange, onNachzahlungChange,
  errors,
}: Props) {
  return (
    <section className="bg-surface border border-line rounded-card p-6 sm:p-8 mb-5">
      <h3 className="font-heading text-lg font-bold text-ink mb-5">
        {de.form.apartmentTitle}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="apartment-size-sqm" className={labelClass}>
            {de.form.sizeSqm}
          </label>
          <input type="number" inputMode="decimal" min="1" max="1000"
            id="apartment-size-sqm" name="apartment-size-sqm" value={sizeSqm}
            onChange={e => onSizeSqmChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'apartmentSizeSqm') && (
            <p className="text-alert text-xs mt-1.5 font-body">{fieldError(errors, 'apartmentSizeSqm')}</p>
          )}
        </div>
        <div>
          <label htmlFor="persons" className={labelClass}>
            {de.form.persons}
          </label>
          <input type="number" inputMode="numeric" min="1" max="20"
            id="persons" name="persons" value={persons}
            onChange={e => onPersonsChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'persons') && (
            <p className="text-alert text-xs mt-1.5 font-body">{fieldError(errors, 'persons')}</p>
          )}
        </div>
        <div>
          <label htmlFor="billing-period-start" className={labelClass}>
            {de.form.billingStart}
          </label>
          <input type="date" id="billing-period-start" name="billing-period-start" value={billingStart}
            onChange={e => onBillingStartChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'billingPeriodStart') && (
            <p className="text-alert text-xs mt-1.5 font-body">{fieldError(errors, 'billingPeriodStart')}</p>
          )}
        </div>
        <div>
          <label htmlFor="billing-period-end" className={labelClass}>
            {de.form.billingEnd}
          </label>
          <input type="date" id="billing-period-end" name="billing-period-end" value={billingEnd}
            onChange={e => onBillingEndChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'billingPeriodEnd') && (
            <p className="text-alert text-xs mt-1.5 font-body">{fieldError(errors, 'billingPeriodEnd')}</p>
          )}
        </div>
        <div>
          <label htmlFor="received-date" className={labelClass}>
            {de.form.receivedDate}
          </label>
          <input type="date" id="received-date" name="received-date" value={receivedDate}
            onChange={e => onReceivedDateChange(e.target.value)} className={inputClass} />
          <p className="text-[11px] text-ink-faint mt-1.5 font-body">{de.form.receivedDateHint}</p>
          {fieldError(errors, 'receivedDate') && (
            <p className="text-alert text-xs mt-1.5 font-body">{fieldError(errors, 'receivedDate')}</p>
          )}
        </div>
        <div>
          <label htmlFor="nachzahlung-eur" className={labelClass}>
            {de.form.nachzahlung}
          </label>
          <input type="number" inputMode="decimal" min="0" step="0.01"
            id="nachzahlung-eur" name="nachzahlung-eur" value={nachzahlung}
            onChange={e => onNachzahlungChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'nachzahlungEur') && (
            <p className="text-alert text-xs mt-1.5 font-body">{fieldError(errors, 'nachzahlungEur')}</p>
          )}
        </div>
      </div>
    </section>
  );
}
