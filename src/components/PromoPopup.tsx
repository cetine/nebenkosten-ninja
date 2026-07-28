import { useEffect, useRef, useState } from 'react';
import { de } from '../i18n/de';
import { PROMO, isPromoActive } from '../../api/_lib/pricing';
import { Gift, X, Copy, Check } from 'lucide-react';

const DISMISS_KEY = 'nn_promo_dismissed';
const SCROLL_TRIGGER_PX = 500;

/**
 * Floating launch-promo card: appears once the visitor has scrolled past the hero, shows the
 * discount code with a copy button, and can be dismissed for the session. Inert outside the
 * promo window (isPromoActive) so it self-retires after the expiry with no code change.
 */
export function PromoPopup() {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isPromoActive(new Date())) return;
    try {
      if (sessionStorage.getItem(DISMISS_KEY)) return;
    } catch { /* sessionStorage unavailable: just show it */ }

    const onScroll = () => {
      if (window.scrollY > SCROLL_TRIGGER_PX) {
        setVisible(true);
        window.removeEventListener('scroll', onScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /**
   * Die Karte liegt fix ueber dem unteren Seitenrand. Am Seitenende steht dort die
   * Footer-Zeile mit Impressum, Datenschutz und AGB — sie sitzt rund 40–58 px ueber
   * dem Viewport-Unterrand und faellt damit immer in das Band, das die Karte belegt
   * (16–196 px). Horizontal ueberlappt es, solange die Karte bis in die linke
   * Spalte reicht, also etwa bis 640 px Viewportbreite: auf Telefonen und kleinen
   * Tablets waeren die Pflichtangaben sonst dauerhaft unerreichbar.
   * Deshalb reserviert die Karte, solange sie sichtbar ist, exakt ihre eigene Hoehe
   * als Innenabstand am Seitenende. Aussehen und Position der Karte bleiben davon
   * unberuehrt; beobachtet wird die Hoehe, weil sie je nach Breite umbricht.
   */
  useEffect(() => {
    const card = cardRef.current;
    if (!visible || !card) return;
    const reserve = () => { document.body.style.paddingBottom = `${card.offsetHeight}px`; };
    reserve();
    const observer = new ResizeObserver(reserve);
    observer.observe(card);
    return () => {
      observer.disconnect();
      document.body.style.paddingBottom = '';
    };
  }, [visible]);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch { /* ignore */ }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PROMO.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard blocked: no-op */ }
  };

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={de.paywall.promoPopupTitle}
      className="fixed bottom-4 right-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-card border border-line bg-surface p-5 shadow-[0_1px_2px_rgba(20,24,26,0.04),0_24px_48px_-24px_rgba(20,24,26,0.30)] animate-[fadeSlideIn_0.25s_ease-out]"
    >
      <button
        type="button"
        onClick={dismiss}
        aria-label={de.paywall.promoDismiss}
        className="absolute top-3 right-3 text-ink-faint hover:text-ink transition-colors duration-150 cursor-pointer"
      >
        <X size={16} aria-hidden="true" />
      </button>

      <div className="flex items-start gap-2.5 pr-6">
        <Gift size={18} className="mt-0.5 flex-shrink-0 text-green" strokeWidth={2} aria-hidden="true" />
        <div>
          <p className="font-heading text-lg font-bold leading-tight text-ink">{de.paywall.promoPopupTitle}</p>
          <p className="mt-1 text-sm font-body leading-relaxed text-ink-soft">{de.paywall.promoPopupText}</p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 rounded-input border border-line-strong bg-panel py-1.5 pl-3 pr-1.5">
        <span className="flex-1 font-mono text-base font-semibold tracking-wide text-ink">{PROMO.code}</span>
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center gap-1.5 rounded-btn bg-green px-3 py-2 text-sm font-body font-semibold text-white hover:bg-green-deep active:translate-y-px transition-[background-color] duration-150 cursor-pointer"
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copied ? de.paywall.promoCopied : de.paywall.promoCopy}
        </button>
      </div>
    </div>
  );
}
