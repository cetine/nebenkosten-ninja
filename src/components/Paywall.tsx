import { useState } from 'react';
import { de } from '../i18n/de';
import { startCheckout, InvalidPromoError } from '../payment/client';
import { Check, Loader2, ShieldCheck, Undo2, Tag } from 'lucide-react';

type Props = {
  onBeforeRedirect: () => void;
};

export function Paywall({ onBeforeRedirect }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPromo, setShowPromo] = useState(false);
  const [promoCode, setPromoCode] = useState('');

  const handlePay = async () => {
    setBusy(true);
    setError(null);
    try {
      onBeforeRedirect();
      const url = await startCheckout(promoCode.trim() || undefined);
      window.location.href = url;
    } catch (e) {
      setError(e instanceof InvalidPromoError ? de.paywall.promoInvalid : de.paywall.error);
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white border-2 border-[#0d7a4f] p-7 sm:p-9">
      <div className="grid sm:grid-cols-[1.2fr_1fr] gap-8">
        <div>
          <h3 className="font-heading text-2xl sm:text-[1.7rem] font-semibold text-[#1d1d1f] mb-2 leading-tight">
            {de.paywall.title}
          </h3>
          <p className="text-sm text-[#52514c] font-body leading-relaxed mb-5">{de.paywall.subtitle}</p>

          <ul className="space-y-2.5 mb-7">
            {de.paywall.bullets.map(bullet => (
              <li key={bullet} className="flex items-start gap-2.5 text-sm font-body text-[#1d1d1f]">
                <Check size={16} className="text-[#0d7a4f] mt-0.5 flex-shrink-0" strokeWidth={2.5} />
                {bullet}
              </li>
            ))}
          </ul>

          <button
            onClick={() => void handlePay()}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2.5 bg-[#0d7a4f] hover:bg-[#0a6943] disabled:opacity-60 text-white px-7 py-4 rounded-xl font-body font-semibold text-base active:scale-[0.99] transition-all duration-150 cursor-pointer w-full sm:w-auto"
          >
            {busy ? <Loader2 size={18} className="animate-spin" /> : null}
            {busy ? de.paywall.processing : `${de.paywall.cta} – ${de.paywall.price}`}
          </button>
          <p className="text-xs text-[#75736c] font-body mt-3">{de.paywall.priceNote}</p>

          {showPromo ? (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Tag size={13} className="text-[#75736c]" />
              <input
                type="text"
                value={promoCode}
                onChange={e => { setPromoCode(e.target.value); setError(null); }}
                placeholder={de.paywall.promoPlaceholder}
                aria-label={de.paywall.promoToggle}
                autoCapitalize="characters"
                className="bg-white border border-[#ddd9cd] rounded-lg px-3 py-2 text-sm font-body text-[#1d1d1f] uppercase placeholder:normal-case placeholder:text-[#a5a294] focus:outline-none focus:ring-2 focus:ring-[#0d7a4f]/30 focus:border-[#0d7a4f] transition-all duration-150 w-40"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowPromo(true)}
              className="mt-4 inline-flex items-center gap-1.5 text-xs text-[#75736c] hover:text-[#0d7a4f] font-body transition-colors cursor-pointer"
            >
              <Tag size={12} />
              {de.paywall.promoToggle}
            </button>
          )}

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-4 text-xs text-[#75736c] font-body">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={13} />
              {de.paywall.securePayment}
            </span>
            <span className="flex items-center gap-1.5">
              <Undo2 size={13} />
              {de.paywall.guarantee}
            </span>
          </div>

          {error && <p className="mt-4 text-sm text-[#c23b4b] font-body">{error}</p>}
        </div>

        {/* Price anchors */}
        <div className="bg-[#f1efe9] rounded-xl p-5 self-start">
          <p className="text-[11px] font-body font-semibold uppercase tracking-wider text-[#75736c] mb-3">
            {de.paywall.anchorTitle}
          </p>
          <table className="w-full text-sm font-body">
            <tbody>
              {de.paywall.anchors.map(anchor => (
                <tr key={anchor.name} className="border-b border-[#ddd9cd]">
                  <td className="py-2.5 pr-2 text-[#52514c]">{anchor.name}</td>
                  <td className="py-2.5 text-right text-[#52514c] whitespace-nowrap">{anchor.price}</td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pr-2 font-semibold text-[#1d1d1f]">{de.paywall.anchorSelf.name}</td>
                <td className="py-2.5 text-right font-semibold text-[#0d7a4f] whitespace-nowrap">{de.paywall.anchorSelf.price}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
