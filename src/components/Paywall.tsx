import { useEffect, useState } from 'react';
import { de } from '../i18n/de';
import { isPromoActive, matchesPromoCode, PROMO_PRICE_LABEL } from '../../api/_lib/pricing';
import { startCheckout, InvalidPromoError } from '../payment/client';
import { track } from '../analytics/track';
import { Check, Loader2, ShieldCheck, Tag } from 'lucide-react';

type Props = {
  /** Fingerprint of the report being purchased: binds the payment to this bill */
  reportKey: string;
  onBeforeRedirect: () => void;
};

export function Paywall({ reportKey, onBeforeRedirect }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPromo, setShowPromo] = useState(false);
  const [promoCode, setPromoCode] = useState('');
  /**
   * Was der Client ueber den eingegebenen Code sagen kann:
   *   'keiner'    nichts eingegeben oder noch nicht uebernommen
   *   'bekannt'   der beworbene Aktionscode, Rabatt und Endpreis sind hier berechenbar
   *   'unbekannt' irgendein anderer Code, ueber den nur Stripe entscheiden kann
   *
   * Frueher gab es nur applied=true|false, und false hiess "ungueltig". Damit erklaerte
   * die Oberflaeche jeden serverseitig angelegten Gutschein fuer ungueltig, obwohl der
   * Kauf mit ihm funktioniert haette: `resolvePromotionCode` in api/_lib/core.ts fragt
   * die Stripe-API nach ALLEN aktiven Codes, waehrend der Client nur den einen kennt,
   * der in pricing.ts steht. Ueber Codes, die er nicht kennen kann, urteilt er jetzt
   * nicht mehr - das tut beim Bezahlen die Instanz, die es tatsaechlich weiss.
   */
  const [codeStatus, setCodeStatus] = useState<'keiner' | 'bekannt' | 'unbekannt'>('keiner');
  // § 356 Abs. 6 Nr. 2 BGB double-declaration (lit. b + c), required before every
  // purchase — deliberately plain component state, NOT persisted to
  // localStorage/sessionStorage: a confirmation that survives a page reload
  // or a later purchase would no longer be a confirmation, just a setting.
  const [widerrufConsent, setWiderrufConsent] = useState(false);

  const handleApply = () => {
    setError(null);
    if (!promoCode.trim()) {
      setCodeStatus('keiner');
      return;
    }
    setCodeStatus(matchesPromoCode(promoCode) && isPromoActive(new Date()) ? 'bekannt' : 'unbekannt');
  };

  useEffect(() => {
    track('paywall_shown');
  }, []);

  const handlePay = async () => {
    // The button is `aria-disabled`, not `disabled` — so it stays focusable/tabbable
    // for keyboard and screen-reader users (see the button's comment below for why),
    // which means a click/Enter/Space still reaches this handler even while "locked".
    // This guard is therefore the ACTUAL gate, not just defense in depth: it must
    // never redirect to Stripe without the confirmation, or while a request is
    // already in flight.
    if (busy || !widerrufConsent) return;
    setBusy(true);
    setError(null);
    try {
      onBeforeRedirect();
      const promo = promoCode.trim();
      const url = await startCheckout(reportKey, promo || undefined);
      // Only after the server accepted the code and created the session: counts
      // real redemptions, not pay-button attempts with an invalid code.
      if (promo) track('promo_used');
      window.location.href = url;
    } catch (e) {
      setError(e instanceof InvalidPromoError ? de.paywall.promoInvalid : de.paywall.error);
      setBusy(false);
    }
  };

  return (
    <div className="rounded-card bg-surface border-2 border-green p-7 sm:p-9">
      <div className="grid sm:grid-cols-[1.2fr_1fr] gap-8">
        <div>
          <h3 className="font-heading text-2xl sm:text-[1.7rem] font-bold text-ink mb-2 leading-tight">
            {de.paywall.title}
          </h3>
          <p className="text-sm text-ink-soft font-body leading-relaxed mb-5">{de.paywall.subtitle}</p>

          <ul className="space-y-2.5 mb-7">
            {de.paywall.bullets.map(bullet => (
              <li key={bullet} className="flex items-start gap-2.5 text-sm font-body text-ink">
                <Check size={16} className="text-green mt-0.5 flex-shrink-0" strokeWidth={2.5} aria-hidden="true" />
                {bullet}
              </li>
            ))}
          </ul>

          <div className="mb-4">
            <label htmlFor="widerruf-consent" className="flex items-start gap-2.5 text-sm font-body text-ink cursor-pointer">
              <input
                type="checkbox"
                id="widerruf-consent"
                name="widerruf-consent"
                checked={widerrufConsent}
                onChange={e => setWiderrufConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 flex-shrink-0 accent-green cursor-pointer"
              />
              <span>{de.paywall.widerrufConsent}</span>
            </label>
            {!widerrufConsent && (
              <p id="widerruf-consent-hint" className="mt-1.5 ml-6 text-xs text-ink-faint font-body">
                {de.paywall.widerrufConsentRequired}
              </p>
            )}
          </div>

          <button
            onClick={() => void handlePay()}
            // aria-disabled (not the `disabled` attribute) on purpose: a natively
            // `disabled` button is pulled out of the tab order, so a keyboard/
            // screen-reader user tabbing through the form would skip it entirely
            // and never hear the aria-describedby reason below — exactly the
            // audience that connection was meant for. Staying focusable means the
            // actual gate has to live in handlePay() (see its comment), not here.
            aria-disabled={busy || !widerrufConsent}
            aria-describedby={widerrufConsent ? undefined : 'widerruf-consent-hint'}
            className={`inline-flex items-center justify-center gap-2.5 bg-green hover:bg-green-deep text-white px-7 py-4 rounded-btn font-body font-semibold text-base whitespace-nowrap transition-[background-color] duration-150 ease-out w-full sm:w-auto ${
              busy || !widerrufConsent ? 'opacity-60 cursor-not-allowed' : 'active:translate-y-px cursor-pointer'
            }`}
          >
            {busy ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : null}
            {busy ? de.paywall.processing : `${de.paywall.cta} – ${codeStatus === 'bekannt' ? PROMO_PRICE_LABEL : de.paywall.price}`}
          </button>
          <p className="text-xs text-ink-faint font-body mt-3">{de.paywall.priceNote}</p>

          {showPromo ? (
            <div className="mt-4">
              <label
                htmlFor="promo-code"
                className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint mb-1.5"
              >
                <Tag size={12} aria-hidden="true" />
                {de.paywall.promoLabel}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  id="promo-code"
                  name="promo-code"
                  value={promoCode}
                  onChange={e => { setPromoCode(e.target.value); setCodeStatus('keiner'); setError(null); }}
                  placeholder={de.paywall.promoPlaceholder}
                  autoCapitalize="characters"
                  className="bg-surface border border-line-strong rounded-input px-3 py-2 text-base sm:text-sm font-mono text-ink uppercase placeholder:normal-case placeholder:font-body placeholder:text-ink-faint focus:outline-none focus:border-green focus:ring-2 focus:ring-green/25 transition-[border-color] duration-150 w-40"
                />
                <button
                  type="button"
                  onClick={handleApply}
                  className="rounded-btn border border-line-strong bg-surface px-3 py-2 text-sm font-body font-semibold text-ink hover:border-ink active:translate-y-px transition-[border-color] duration-150 cursor-pointer"
                >
                  {de.paywall.promoApply}
                </button>
              </div>
              {codeStatus === 'bekannt' && (
                <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-body text-ink">
                  <span className="flex items-center gap-1.5">
                    <Check size={14} className="text-green" strokeWidth={2.5} aria-hidden="true" />
                    {de.paywall.promoApplied}
                  </span>
                  <span className="font-semibold">{PROMO_PRICE_LABEL}</span>
                  <span className="text-ink-faint line-through">{de.paywall.price}</span>
                </p>
              )}
              {codeStatus === 'unbekannt' && (
                <p className="mt-2 text-sm font-body text-ink-soft">{de.paywall.promoDeferred}</p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowPromo(true)}
              className="mt-2 py-2 inline-flex items-center gap-1.5 text-xs text-ink-faint hover:text-green font-body transition-colors duration-150 cursor-pointer"
            >
              <Tag size={12} aria-hidden="true" />
              {de.paywall.promoToggle}
            </button>
          )}

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 mt-4 text-xs text-ink-faint font-body">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={13} aria-hidden="true" />
              {de.paywall.securePayment}
            </span>
          </div>

          {error && <p className="mt-4 text-sm text-alert font-body">{error}</p>}
        </div>

        {/* Preisanker: echte Vergleichswerte */}
        <div className="bg-panel rounded-card p-5 self-start">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-ink-faint mb-3">
            {de.paywall.anchorTitle}
          </p>
          <table className="w-full text-sm font-body tabular-nums">
            <tbody>
              {de.paywall.anchors.map(anchor => (
                <tr key={anchor.name} className="border-b border-line">
                  <td className="py-2.5 pr-2 text-ink-soft">{anchor.name}</td>
                  <td className="py-2.5 text-right text-ink-soft whitespace-nowrap">{anchor.price}</td>
                </tr>
              ))}
              <tr>
                <td className="py-2.5 pr-2 font-semibold text-ink">{de.paywall.anchorSelf.name}</td>
                <td className="py-2.5 text-right font-semibold text-green whitespace-nowrap">{de.paywall.anchorSelf.price}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
