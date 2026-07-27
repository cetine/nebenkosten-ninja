import { de } from '../i18n/de';
import { PROMO, isPromoActive } from '../../api/_lib/pricing';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { LedgerRowHeader } from './report/primitives';
import { useReveal } from '../hooks/useReveal';

/** Echtes Produkt-Artefakt: ein Auszug aus dem Prüfbericht, als Ledger gesetzt */
function SampleReport() {
  return (
    <figure className="bg-surface border border-line rounded-card shadow-[0_1px_2px_rgba(20,24,26,0.04),0_20px_40px_-24px_rgba(20,24,26,0.18)] text-left w-full max-w-md">
      <figcaption className="flex items-baseline justify-between border-b border-line px-5 py-3">
        <span className="doc-label text-ink-faint">Prüfbericht · Auszug</span>
        <span className="font-mono text-[11px] text-ink-faint">Beispiel</span>
      </figcaption>

      <div className="px-5 divide-y divide-line">
        <div className="py-4">
          <LedgerRowHeader
            className="gap-x-2 mb-1"
            titleClassName="gap-2 text-[15px] font-semibold text-ink"
            squareTone="bg-alert"
            title="Verwaltungskosten"
            status="nicht umlagefähig"
            statusClassName="text-alert whitespace-nowrap"
          />
          <p className="text-[13px] text-ink-soft leading-relaxed">
            Dürfen nicht auf Mieter umgelegt werden. Die Position lässt sich vollständig bestreiten.
          </p>
          <p className="font-mono text-[11px] text-ink-faint mt-2 tabular-nums">§2 BetrKV · strittig 138,56 €</p>
        </div>

        <LedgerRowHeader
          className="py-4 gap-x-2"
          titleClassName="gap-2 text-[15px] font-semibold text-ink"
          squareTone="bg-ok"
          title="Grundsteuer"
          status="im Normbereich"
          statusClassName="text-ok whitespace-nowrap"
        />

        <div className="py-3.5 flex items-center gap-2">
          <span className="font-mono text-[11px] text-ink-faint">+2</span>
          <span className="text-[13px] text-ink-faint">weitere Befunde im Komplett-Report</span>
        </div>
      </div>
    </figure>
  );
}

export function Landing({ onStart }: { onStart: () => void }) {
  const checksRef = useReveal<HTMLDivElement>({ stagger: 50 });
  const stepsRef = useReveal<HTMLOListElement>({ stagger: 50 });
  const faqRef = useReveal<HTMLDivElement>({ stagger: 40 });

  const cta = (extra = '') => (
    <button
      onClick={onStart}
      className={`inline-flex items-center gap-2.5 bg-green text-white px-6 py-3.5 rounded-btn font-semibold text-[15px] whitespace-nowrap hover:bg-green-deep active:translate-y-px transition-[background-color] duration-150 ease-out cursor-pointer ${extra}`}
    >
      {de.app.ctaButton}
      <ArrowRight size={17} aria-hidden="true" />
    </button>
  );

  return (
    <div className="animate-[riseIn_0.4s_ease-out]">
      {isPromoActive(new Date()) && (
        <div className="mb-6 rounded-input bg-panel border border-line px-4 py-2.5 text-center text-sm font-body text-ink-soft">
          {de.paywall.promoBanner.split('{code}')[0]}
          <span className="font-mono font-semibold text-green">{PROMO.code}</span>
          {de.paywall.promoBanner.split('{code}')[1]}
        </div>
      )}
      {/* Hero */}
      <section className="pt-10 pb-16 sm:pt-14 sm:pb-20">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
          <div>
            <h1 lang="de" className="font-heading text-[2.6rem] leading-[1.03] sm:text-[3.4rem] lg:text-[3.75rem] font-extrabold text-ink tracking-[-0.03em] mb-6">
              Jede zweite Abrechnung ist falsch.<br className="hidden sm:block" />
              <span className="text-green"> Deine auch?</span>
            </h1>
            <p className="text-[17px] sm:text-lg text-ink-soft leading-relaxed mb-8 max-w-xl">
              {de.app.heroText}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {cta()}
              <span className="font-mono text-[12px] text-ink-faint">
                ohne Registrierung · 100 % im Browser
              </span>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <SampleReport />
          </div>
        </div>
      </section>

      {/* Trust strip: belegte Zahlen, keine erfundenen Metriken */}
      <section className="grid grid-cols-1 sm:grid-cols-3 border-y border-line">
        {de.landing.stats.map((stat, i) => (
          <div key={stat.value} className={`py-7 sm:py-8 ${i > 0 ? 'sm:pl-8 sm:border-l border-line border-t sm:border-t-0' : ''}`}>
            <p className="font-heading text-3xl sm:text-[2.4rem] font-extrabold text-ink tracking-tight leading-none mb-2 tabular-nums">{stat.value}</p>
            <p className="text-[14px] text-ink-soft leading-snug mb-1.5 max-w-[24ch]">{stat.label}</p>
            <p className="font-mono text-[11px] text-ink-faint">{stat.source}</p>
          </div>
        ))}
      </section>

      {/* Signature-Sektion: die Prüfungen, jede mit ihrer Rechtsgrundlage */}
      <section className="-mx-5 sm:-mx-6 my-20 px-5 sm:px-6 py-16 sm:py-20 bg-night text-white sm:rounded-card">
        <div className="max-w-5xl mx-auto">
          <h2 className="font-heading text-3xl sm:text-[2.6rem] font-extrabold tracking-[-0.02em] leading-tight mb-3 max-w-2xl">
            {de.landing.checksTitle} – jede Prüfung mit klarem Paragraf.
          </h2>
          <p className="text-[15px] text-night-ink leading-relaxed mb-12 max-w-2xl">{de.landing.checksIntro}</p>

          <div ref={checksRef} className="grid sm:grid-cols-2 gap-x-12">
            {de.landing.checks.map(check => (
              <div key={check.title} className="border-t border-night-line py-5">
                <div className="flex flex-wrap items-baseline gap-x-2.5 mb-1.5">
                  <h3 className="text-[15px] font-semibold text-white">{check.title}</h3>
                  <span className="font-mono text-[11px] text-mint/80 whitespace-nowrap">{check.ref}</span>
                </div>
                <p className="text-[13.5px] text-night-ink leading-relaxed">{check.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* So funktioniert es: echte Ordinalfolge, Nummern erlaubt */}
      <section className="mb-20">
        <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-10">
          {de.landing.howTitle}
        </h2>
        <ol ref={stepsRef} className="grid sm:grid-cols-3 gap-x-8 gap-y-8">
          {de.landing.steps.map((step, i) => (
            <li key={step.title} className="border-t-2 border-ink pt-4">
              <p className="font-heading text-2xl font-extrabold text-green leading-none mb-3 tabular-nums" aria-hidden="true">{i + 1}.</p>
              <h3 className="text-[17px] font-bold text-ink mb-2">{step.title}</h3>
              <p className="text-[14px] text-ink-soft leading-relaxed">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Preise */}
      <section className="mb-20">
        <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-10">
          {de.landing.pricingTitle}
        </h2>
        <div className="grid sm:grid-cols-2 gap-4 max-w-3xl">
          <div className="bg-surface border border-line rounded-card p-7">
            <h3 className="text-[15px] font-semibold text-ink-soft mb-2">{de.landing.freeTier.name}</h3>
            <p className="font-heading text-[2.6rem] font-extrabold text-ink tracking-tight mb-6 leading-none tabular-nums">{de.landing.freeTier.price}</p>
            <ul className="space-y-3">
              {de.landing.freeTier.bullets.map(b => (
                <li key={b} className="flex items-start gap-2.5 text-[14px] text-ink-soft">
                  <span className="mt-2 w-1 h-1 rounded-full bg-ink-faint flex-shrink-0" />
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-surface border-2 border-green rounded-card p-7">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-green mb-2">
              {de.landing.paidTier.badge}
            </p>
            <h3 className="text-[15px] font-semibold text-ink-soft mb-2">{de.landing.paidTier.name}</h3>
            <p className="font-heading text-[2.6rem] font-extrabold text-green tracking-tight mb-6 leading-none tabular-nums">{de.landing.paidTier.price}</p>
            <ul className="space-y-3">
              {de.landing.paidTier.bullets.map(b => (
                <li key={b} className="flex items-start gap-2.5 text-[14px] text-ink">
                  <span className="mt-2 w-1 h-1 rounded-full bg-green flex-shrink-0" />
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-[13px] text-ink-faint mt-6 max-w-2xl leading-relaxed">
          Zum Vergleich: Mieterverein 62–99 €/Jahr · anwaltliche Prüfung ab 200 € · Online-Anwaltscheck 64–94 €.
          Es gilt eine 14-Tage-Geld-zurück-Garantie.
        </p>
      </section>

      {/* FAQ */}
      <section className="max-w-2xl mb-14">
        <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-8">
          {de.landing.faqTitle}
        </h2>
        <div ref={faqRef} className="divide-y divide-line border-y border-line">
          {de.landing.faq.map(({ q, a }) => (
            <details key={q} className="group py-4">
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-semibold text-[15px] text-ink [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown size={16} className="text-ink-faint flex-shrink-0 group-open:rotate-180 transition-transform duration-200 ease-out" />
              </summary>
              <p className="text-[14px] text-ink-soft leading-relaxed mt-3">{a}</p>
            </details>
          ))}
        </div>
        <div className="mt-8">{cta()}</div>
      </section>
    </div>
  );
}
