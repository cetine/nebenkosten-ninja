import { de } from '../i18n/de';
import { ArrowRight, Check, ChevronDown, XCircle, CheckCircle2, Lock, ScrollText } from 'lucide-react';

/** Static, true-to-product preview of a report finding — shows what users get */
function SampleReport() {
  return (
    <div className="bg-white rounded-2xl border border-[#ddd9cd] shadow-[0_8px_30px_rgba(29,29,31,0.08)] p-5 text-left max-w-md w-full">
      <p className="text-[11px] font-body font-semibold uppercase tracking-wider text-[#75736c] mb-3">
        Beispiel aus einem Prüfbericht
      </p>
      <div className="border-l-4 border-[#c23b4b] bg-[#faf9f6] rounded-xl p-4 mb-2.5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-sm font-body font-semibold text-[#1d1d1f]">Verwaltungskosten</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-body font-medium text-[#c23b4b]">
            <XCircle size={11} /> nicht umlagefähig
          </span>
        </div>
        <p className="text-xs text-[#1d1d1f]/70 font-body leading-relaxed">
          Verwaltungskosten dürfen nicht auf Mieter umgelegt werden – die Position
          (138,56 €) können Sie vollständig bestreiten.
        </p>
        <p className="text-[11px] text-[#75736c] font-body mt-1.5">§2 BetrKV · strittig: 138,56 €</p>
      </div>
      <div className="border-l-4 border-[#2e9e5b] bg-[#faf9f6] rounded-xl p-4 mb-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-body font-semibold text-[#1d1d1f]">Grundsteuer</span>
          <span className="inline-flex items-center gap-1 text-[11px] font-body font-medium text-[#2e9e5b]">
            <CheckCircle2 size={11} /> im normalen Bereich
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-xl bg-[#f1efe9] p-4">
        <Lock size={13} className="text-[#75736c] flex-shrink-0" />
        <span className="text-xs text-[#75736c] font-body">Heizkosten · 1 weiterer Befund im Komplett-Report</span>
      </div>
    </div>
  );
}

export function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div>
      {/* Hero */}
      <div className="py-12 sm:py-20">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-center">
          <div>
            <p className="text-sm font-body font-semibold text-[#0d7a4f] mb-4">
              {de.landing.heroKicker}
            </p>
            <h2 className="font-heading text-4xl sm:text-5xl lg:text-[3.4rem] font-semibold text-[#1d1d1f] tracking-tight leading-[1.08] mb-5">
              Jede zweite Nebenkosten&shy;abrechnung ist fehlerhaft.
              <span className="text-[#0d7a4f]"> Ihre auch?</span>
            </h2>
            <p className="text-lg text-[#52514c] font-body leading-relaxed mb-7 max-w-xl">
              {de.app.heroText}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <button onClick={onStart}
                className="group inline-flex items-center gap-2.5 bg-[#0d7a4f] text-white px-7 py-4 rounded-xl font-body font-semibold text-base hover:bg-[#0a6943] active:scale-[0.99] transition-all duration-150 cursor-pointer">
                {de.app.ctaButton}
                <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform duration-150" />
              </button>
              <p className="text-sm text-[#75736c] font-body">
                Keine Registrierung · keine Datenübertragung
              </p>
            </div>
          </div>
          <div className="flex justify-center lg:justify-end">
            <SampleReport />
          </div>
        </div>
      </div>

      {/* Stats with sources */}
      <section className="border-y border-[#ddd9cd] py-10 mb-20">
        <div className="grid sm:grid-cols-3 gap-8 sm:gap-6">
          {de.landing.stats.map(stat => (
            <div key={stat.value}>
              <p className="font-heading text-3xl sm:text-4xl font-semibold text-[#1d1d1f] mb-1">{stat.value}</p>
              <p className="text-sm text-[#52514c] font-body leading-snug mb-1">{stat.label}</p>
              <p className="text-xs text-[#75736c] font-body">Quelle: {stat.source}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Methodology — what we check, with legal anchors */}
      <section className="mb-20">
        <h3 className="font-heading text-3xl sm:text-4xl font-semibold text-[#1d1d1f] mb-3">
          {de.landing.checksTitle}
        </h3>
        <p className="text-base text-[#52514c] font-body mb-9 max-w-2xl">{de.landing.checksIntro}</p>
        <div className="grid sm:grid-cols-2 gap-x-10 gap-y-7">
          {de.landing.checks.map(check => (
            <div key={check.title} className="flex gap-3.5">
              <ScrollText size={18} className="text-[#0d7a4f] flex-shrink-0 mt-0.5" strokeWidth={1.8} />
              <div>
                <h4 className="font-body font-semibold text-[#1d1d1f] mb-1">
                  {check.title}
                  <span className="ml-2 text-xs font-medium text-[#75736c] bg-[#f1efe9] rounded px-1.5 py-0.5 align-middle whitespace-nowrap">{check.ref}</span>
                </h4>
                <p className="text-sm text-[#52514c] font-body leading-relaxed">{check.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mb-20">
        <h3 className="font-heading text-3xl sm:text-4xl font-semibold text-[#1d1d1f] mb-9">
          {de.landing.howTitle}
        </h3>
        <ol className="grid sm:grid-cols-3 gap-8 sm:gap-6">
          {de.landing.steps.map((step, i) => (
            <li key={step.title} className="border-t-2 border-[#1d1d1f] pt-4">
              <p className="font-heading text-sm text-[#75736c] mb-2">Schritt {i + 1}</p>
              <h4 className="font-body font-semibold text-[#1d1d1f] mb-2">{step.title}</h4>
              <p className="text-sm text-[#52514c] font-body leading-relaxed">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Pricing */}
      <section className="mb-20">
        <h3 className="font-heading text-3xl sm:text-4xl font-semibold text-[#1d1d1f] mb-9">
          {de.landing.pricingTitle}
        </h3>
        <div className="grid sm:grid-cols-2 gap-5 max-w-3xl">
          <div className="bg-white border border-[#ddd9cd] rounded-2xl p-7">
            <h4 className="font-body font-semibold text-[#1d1d1f] mb-1">{de.landing.freeTier.name}</h4>
            <p className="font-heading text-4xl font-semibold text-[#1d1d1f] mb-5">{de.landing.freeTier.price}</p>
            <ul className="space-y-2.5">
              {de.landing.freeTier.bullets.map(b => (
                <li key={b} className="flex items-start gap-2.5 text-sm font-body text-[#52514c]">
                  <Check size={15} className="text-[#75736c] mt-0.5 flex-shrink-0" strokeWidth={2.5} />
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white border-2 border-[#0d7a4f] rounded-2xl p-7 relative">
            <span className="absolute -top-3 left-6 text-[11px] font-body font-semibold uppercase tracking-wider bg-[#0d7a4f] text-white px-2.5 py-1 rounded">
              {de.landing.paidTier.badge}
            </span>
            <h4 className="font-body font-semibold text-[#1d1d1f] mb-1">{de.landing.paidTier.name}</h4>
            <p className="font-heading text-4xl font-semibold text-[#0d7a4f] mb-5">{de.landing.paidTier.price}</p>
            <ul className="space-y-2.5">
              {de.landing.paidTier.bullets.map(b => (
                <li key={b} className="flex items-start gap-2.5 text-sm font-body text-[#52514c]">
                  <Check size={15} className="text-[#0d7a4f] mt-0.5 flex-shrink-0" strokeWidth={2.5} />
                  {b}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-sm text-[#75736c] font-body mt-5">
          Zum Vergleich: Mieterverein 62–99 €/Jahr · anwaltliche Prüfung ab 200 € · Online-Anwaltscheck 64–94 €.
          Es gilt eine 14-Tage-Geld-zurück-Garantie.
        </p>
      </section>

      {/* FAQ */}
      <section className="max-w-2xl mb-12">
        <h3 className="font-heading text-3xl sm:text-4xl font-semibold text-[#1d1d1f] mb-9">
          {de.landing.faqTitle}
        </h3>
        <div className="divide-y divide-[#ddd9cd] border-y border-[#ddd9cd]">
          {de.landing.faq.map(({ q, a }) => (
            <details key={q} className="group py-4">
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-body font-semibold text-sm text-[#1d1d1f] [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown size={16} className="text-[#75736c] flex-shrink-0 group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-sm text-[#52514c] font-body leading-relaxed mt-3">{a}</p>
            </details>
          ))}
        </div>
        <p className="mt-8">
          <button onClick={onStart}
            className="group inline-flex items-center gap-2.5 bg-[#0d7a4f] text-white px-7 py-4 rounded-xl font-body font-semibold text-base hover:bg-[#0a6943] active:scale-[0.99] transition-all duration-150 cursor-pointer">
            {de.app.ctaButton}
            <ArrowRight size={18} className="group-hover:translate-x-0.5 transition-transform duration-150" />
          </button>
        </p>
      </section>
    </div>
  );
}
