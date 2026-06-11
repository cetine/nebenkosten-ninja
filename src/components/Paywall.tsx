import { useState } from 'react';
import { de } from '../i18n/de';
import { startCheckout } from '../payment/client';
import { Check, Lock, Loader2, ShieldCheck } from 'lucide-react';

type Props = {
  /** e.g. "Heizkosten" — the most valuable locked finding, used as teaser */
  teaserCategory?: string;
  teaserSavingEur?: number;
  onBeforeRedirect: () => void;
};

export function Paywall({ teaserCategory, teaserSavingEur, onBeforeRedirect }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePay = async () => {
    setBusy(true);
    setError(null);
    try {
      onBeforeRedirect();
      const url = await startCheckout();
      window.location.href = url;
    } catch {
      setError(de.paywall.error);
      setBusy(false);
    }
  };

  return (
    <div className="relative overflow-hidden rounded-3xl bg-[#1d1d1f] text-white p-8 sm:p-10 shadow-2xl shadow-[#1d1d1f]/20">
      <div
        className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-[#0071e3]/30 blur-3xl pointer-events-none"
        aria-hidden="true"
      />
      <div className="relative">
        <div className="flex items-center gap-2 mb-1">
          <Lock size={15} className="text-[#0a84ff]" />
          <span className="text-xs font-body font-semibold uppercase tracking-wider text-[#0a84ff]">
            {de.paywall.title}
          </span>
        </div>
        <h3 className="font-heading text-2xl sm:text-3xl font-bold mb-2">{de.paywall.subtitle}</h3>

        {teaserCategory && teaserSavingEur !== undefined && teaserSavingEur > 0 && (
          <p className="text-sm text-white/70 font-body mb-5">
            Größter Einzelbefund: <span className="font-semibold text-white">{teaserCategory}</span>{' '}
            mit ca. <span className="font-semibold text-[#30d158]">{teaserSavingEur.toLocaleString('de-DE')} €</span> strittigem Betrag.
          </p>
        )}

        <ul className="space-y-2.5 mb-7">
          {de.paywall.bullets.map(bullet => (
            <li key={bullet} className="flex items-start gap-2.5 text-sm font-body text-white/85">
              <Check size={16} className="text-[#30d158] mt-0.5 flex-shrink-0" strokeWidth={3} />
              {bullet}
            </li>
          ))}
        </ul>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <button
            onClick={() => void handlePay()}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2.5 bg-[#0071e3] hover:bg-[#0077ed] disabled:opacity-60 text-white px-8 py-4 rounded-2xl font-heading font-bold text-lg active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-lg shadow-[#0071e3]/30"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : null}
            {busy ? de.paywall.processing : `${de.paywall.cta} – ${de.paywall.price}`}
          </button>
          <div className="text-xs text-white/50 font-body">
            <p>{de.paywall.priceNote}</p>
            <p className="flex items-center gap-1 mt-0.5">
              <ShieldCheck size={12} />
              {de.paywall.securePayment}
            </p>
          </div>
        </div>

        {error && (
          <p className="mt-4 text-sm text-[#ff6961] font-body">{error}</p>
        )}
      </div>
    </div>
  );
}
