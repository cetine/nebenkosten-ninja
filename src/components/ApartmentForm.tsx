import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';
import { Home, Users, CalendarDays, MailOpen, Euro } from 'lucide-react';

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

const inputClass = "w-full bg-white border border-[#e4e8e5] rounded-xl px-4 py-3 text-sm font-body text-[#14181a] placeholder:text-[#7c8387] focus:outline-none focus:ring-2 focus:ring-[#0c7a46]/30 focus:border-[#0c7a46] transition-all duration-150";

export function ApartmentForm({
  sizeSqm, persons, billingStart, billingEnd, receivedDate, nachzahlung,
  onSizeSqmChange, onPersonsChange, onBillingStartChange, onBillingEndChange,
  onReceivedDateChange, onNachzahlungChange,
  errors,
}: Props) {
  return (
    <div className="bg-[#eef1ef] rounded-3xl p-8 sm:p-10 mb-6">
      <h3 className="font-heading text-lg font-semibold text-[#14181a] mb-5 flex items-center gap-2.5">
        <div className="flex items-center justify-center w-8 h-8 rounded-xl bg-[#0c7a46]/10 text-[#0c7a46]">
          <Home size={15} />
        </div>
        {de.form.apartmentTitle}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-[#14181a] mb-1.5 font-body">
            {de.form.sizeSqm}
          </label>
          <input type="number" min="1" max="1000" value={sizeSqm}
            onChange={e => onSizeSqmChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'apartmentSizeSqm') && (
            <p className="text-red-600 text-xs mt-1.5 font-body">{fieldError(errors, 'apartmentSizeSqm')}</p>
          )}
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-[#14181a] mb-1.5 font-body">
            <Users size={13} className="text-[#7c8387]" />
            {de.form.persons}
          </label>
          <input type="number" min="1" max="20" value={persons}
            onChange={e => onPersonsChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'persons') && (
            <p className="text-red-600 text-xs mt-1.5 font-body">{fieldError(errors, 'persons')}</p>
          )}
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-[#14181a] mb-1.5 font-body">
            <CalendarDays size={13} className="text-[#7c8387]" />
            {de.form.billingStart}
          </label>
          <input type="date" value={billingStart}
            onChange={e => onBillingStartChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'billingPeriodStart') && (
            <p className="text-red-600 text-xs mt-1.5 font-body">{fieldError(errors, 'billingPeriodStart')}</p>
          )}
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-[#14181a] mb-1.5 font-body">
            <CalendarDays size={13} className="text-[#7c8387]" />
            {de.form.billingEnd}
          </label>
          <input type="date" value={billingEnd}
            onChange={e => onBillingEndChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'billingPeriodEnd') && (
            <p className="text-red-600 text-xs mt-1.5 font-body">{fieldError(errors, 'billingPeriodEnd')}</p>
          )}
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-[#14181a] mb-1.5 font-body">
            <MailOpen size={13} className="text-[#7c8387]" />
            {de.form.receivedDate}
          </label>
          <input type="date" value={receivedDate}
            onChange={e => onReceivedDateChange(e.target.value)} className={inputClass} />
          <p className="text-[11px] text-[#7c8387] mt-1.5 font-body">{de.form.receivedDateHint}</p>
          {fieldError(errors, 'receivedDate') && (
            <p className="text-red-600 text-xs mt-1.5 font-body">{fieldError(errors, 'receivedDate')}</p>
          )}
        </div>
        <div>
          <label className="flex items-center gap-1.5 text-sm font-medium text-[#14181a] mb-1.5 font-body">
            <Euro size={13} className="text-[#7c8387]" />
            {de.form.nachzahlung}
          </label>
          <input type="number" min="0" step="0.01" value={nachzahlung}
            onChange={e => onNachzahlungChange(e.target.value)} className={inputClass} />
          {fieldError(errors, 'nachzahlungEur') && (
            <p className="text-red-600 text-xs mt-1.5 font-body">{fieldError(errors, 'nachzahlungEur')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
