import { de } from '../i18n/de';
import { ArrowRight, ChevronDown } from 'lucide-react';

/** True-to-product preview of a finding — shows the actual output, hairline-precise */
function SampleReport() {
  return (
    <div className="bg-surface border border-line rounded-xl shadow-[0_1px_2px_rgba(20,24,26,0.04),0_20px_40px_-24px_rgba(20,24,26,0.18)] p-5 text-left w-full max-w-md">
      <p className="eyebrow text-ink-faint mb-4">Beispiel · Prüfbericht</p>

      <div className="border-l-2 border-alert pl-4 py-1 mb-4">
        <div className="flex items-baseline justify-between gap-2 mb-1">
          <span className="text-[15px] font-semibold text-ink">Verwaltungskosten</span>
          <span className="font-mono text-[11px] text-alert whitespace-nowrap">nicht umlagefähig</span>
        </div>
        <p className="text-[13px] text-ink-soft leading-relaxed">
          Dürfen nicht auf Mieter umgelegt werden. Die Position lässt sich vollständig bestreiten.
        </p>
        <p className="font-mono text-[11px] text-ink-faint mt-2">§2 BetrKV · strittig 138,56 €</p>
      </div>

      <div className="border-l-2 border-ok pl-4 py-1 mb-4 flex items-baseline justify-between gap-2">
        <span className="text-[15px] font-semibold text-ink">Grundsteuer</span>
        <span className="font-mono text-[11px] text-ok">im Normbereich</span>
      </div>

      <div className="flex items-center gap-2 border-t border-line pt-3.5">
        <span className="font-mono text-[11px] text-ink-faint">+2</span>
        <span className="text-[13px] text-ink-faint">weitere Befunde im Komplett-Report</span>
      </div>
    </div>
  );
}

export function Landing({ onStart }: { onStart: () => void }) {
  const cta = (extra = '') => (
    <button
      onClick={onStart}
      className={`group inline-flex items-center gap-2.5 bg-green text-white px-6 py-3.5 rounded-lg font-semibold text-[15px] hover:bg-green-deep active:scale-[0.99] transition-all duration-150 cursor-pointer ${extra}`}
    >
      {de.app.ctaButton}
      <ArrowRight size={17} className="group-hover:translate-x-0.5 transition-transform duration-150" />
    </button>
  );

  return (
    <div className="animate-[riseIn_0.4s_ease-out]">
      {/* Hero */}
      <section className="pt-10 pb-16 sm:pt-14 sm:pb-20">
        <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-12 lg:gap-16 items-center">
          <div>
            <p className="eyebrow text-green mb-5">{de.landing.heroKicker}</p>
            <h1 className="font-heading text-[2.6rem] leading-[1.03] sm:text-[3.4rem] lg:text-[3.75rem] font-extrabold text-ink tracking-[-0.03em] mb-6">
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

      {/* Trust strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 border-y border-line">
        {de.landing.stats.map((stat, i) => (
          <div key={stat.value} className={`py-7 sm:py-8 ${i > 0 ? 'sm:pl-8 sm:border-l border-line border-t sm:border-t-0' : ''}`}>
            <p className="font-heading text-3xl sm:text-[2.4rem] font-extrabold text-ink tracking-tight leading-none mb-2">{stat.value}</p>
            <p className="text-[14px] text-ink-soft leading-snug mb-1.5 max-w-[24ch]">{stat.label}</p>
            <p className="font-mono text-[11px] text-ink-faint">{stat.source}</p>
          </div>
        ))}
      </section>

      {/* Dark signature section — the checks */}
      <section className="relative -mx-5 sm:-mx-6 my-20 px-5 sm:px-6 py-16 sm:py-20 bg-night text-white overflow-hidden">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[36rem] h-[36rem] rounded-full bg-mint/10 blur-[120px] pointer-events-none" />
        <div className="relative max-w-5xl mx-auto">
          <p className="eyebrow text-mint mb-4">Methodik · zehn Prüfungen</p>
          <h2 className="font-heading text-3xl sm:text-[2.6rem] font-extrabold tracking-[-0.02em] leading-tight mb-3 max-w-2xl">
            {de.landing.checksTitle} – jede mit klarem Paragraf.
          </h2>
          <p className="text-[15px] text-white/60 leading-relaxed mb-12 max-w-2xl">{de.landing.checksIntro}</p>

          <div className="grid sm:grid-cols-2 gap-x-12 gap-y-8">
            {de.landing.checks.map((check, i) => (
              <div key={check.title} className="flex gap-4 border-t border-night-line pt-5">
                <span className="font-mono text-[13px] text-mint/70 leading-none pt-0.5 tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <div className="flex flex-wrap items-baseline gap-x-2.5 mb-1.5">
                    <h3 className="text-[15px] font-semibold text-white">{check.title}</h3>
                    <span className="font-mono text-[11px] text-mint/80 whitespace-nowrap">{check.ref}</span>
                  </div>
                  <p className="text-[13.5px] text-white/55 leading-relaxed">{check.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="mb-20">
        <p className="eyebrow text-green mb-4">In 60 Sekunden</p>
        <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-10">
          {de.landing.howTitle}
        </h2>
        <ol className="grid sm:grid-cols-3 gap-x-8 gap-y-8">
          {de.landing.steps.map((step, i) => (
            <li key={step.title} className="border-t-2 border-ink pt-4">
              <p className="font-mono text-[12px] text-green mb-3">SCHRITT {i + 1}</p>
              <h3 className="text-[17px] font-bold text-ink mb-2">{step.title}</h3>
              <p className="text-[14px] text-ink-soft leading-relaxed">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pricing */}
      <section className="mb-20">
        <p className="eyebrow text-green mb-4">Preise</p>
        <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-10">
          {de.landing.pricingTitle}
        </h2>
        <div className="grid sm:grid-cols-2 gap-4 max-w-3xl">
          <div className="bg-surface border border-line rounded-xl p-7">
            <h3 className="text-[15px] font-semibold text-ink-soft mb-2">{de.landing.freeTier.name}</h3>
            <p className="font-heading text-[2.6rem] font-extrabold text-ink tracking-tight mb-6 leading-none">{de.landing.freeTier.price}</p>
            <ul className="space-y-3">
              {de.landing.freeTier.bullets.map(b => (
                <li key={b} className="flex items-start gap-2.5 text-[14px] text-ink-soft">
                  <span className="mt-2 w-1 h-1 rounded-full bg-ink-faint flex-shrink-0" />
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-surface border-2 border-green rounded-xl p-7 relative">
            <span className="absolute -top-2.5 left-6 font-mono text-[10px] font-medium uppercase tracking-wider bg-green text-white px-2.5 py-1 rounded">
              {de.landing.paidTier.badge}
            </span>
            <h3 className="text-[15px] font-semibold text-ink-soft mb-2">{de.landing.paidTier.name}</h3>
            <p className="font-heading text-[2.6rem] font-extrabold text-green tracking-tight mb-6 leading-none">{de.landing.paidTier.price}</p>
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
        <p className="eyebrow text-green mb-4">Fragen</p>
        <h2 className="font-heading text-3xl sm:text-4xl font-extrabold text-ink tracking-tight mb-8">
          {de.landing.faqTitle}
        </h2>
        <div className="divide-y divide-line border-y border-line">
          {de.landing.faq.map(({ q, a }) => (
            <details key={q} className="group py-4">
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-semibold text-[15px] text-ink [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown size={16} className="text-ink-faint flex-shrink-0 group-open:rotate-180 transition-transform duration-200" />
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
