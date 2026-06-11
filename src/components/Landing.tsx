import { de } from '../i18n/de';
import {
  BarChart3, Scale, Shield, Clock, UserX, Flag, ArrowRight,
  Upload, Search, Coins, Check, ChevronDown,
} from 'lucide-react';

const STEP_ICONS = [Upload, Search, Coins];

export function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div>
      {/* Hero */}
      <div className="relative overflow-hidden py-16 sm:py-24">
        <div className="absolute pointer-events-none w-[500px] h-[500px] rounded-full blur-3xl animate-pulse"
          style={{ background: '#0071e3', opacity: 0.05, top: '-100px', left: '-100px' }} />
        <div className="absolute pointer-events-none w-[400px] h-[400px] rounded-full blur-3xl animate-pulse"
          style={{ background: '#34c759', opacity: 0.04, top: '100px', right: '-80px' }} />

        <div className="relative max-w-2xl mx-auto text-center">
          <h2 className="font-heading text-5xl sm:text-6xl lg:text-7xl font-extrabold text-[#1d1d1f] tracking-tight leading-[1.05] mb-5">
            Stimmt deine Neben&shy;kosten&shy;abrechnung?
          </h2>
          <p className="text-lg sm:text-xl text-[#86868b] font-body leading-relaxed mb-8">
            {de.app.heroText}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-10">
            {[
              { icon: BarChart3, label: 'Benchmark-Vergleich', color: '#0071e3' },
              { icon: Scale, label: 'BetrKV & BGB geprüft', color: '#34c759' },
              { icon: Shield, label: 'Daten bleiben im Browser', color: '#a855f7' },
            ].map(({ icon: Icon, label, color }) => (
              <div key={label}
                className="flex items-center gap-2.5 bg-[#f5f5f7] rounded-full px-4 py-2 text-sm font-medium text-[#1d1d1f]">
                <div className="flex items-center justify-center w-6 h-6 rounded-full" style={{ backgroundColor: `${color}1a` }}>
                  <Icon size={13} style={{ color }} />
                </div>
                <span>{label}</span>
              </div>
            ))}
          </div>

          <button onClick={onStart}
            className="group inline-flex items-center gap-2.5 bg-[#0071e3] text-white px-8 py-4 rounded-2xl font-heading font-bold text-lg hover:bg-[#0077ed] active:scale-[0.98] transition-all duration-200 cursor-pointer shadow-lg shadow-[#0071e3]/20">
            {de.app.ctaButton}
            <ArrowRight size={20} className="group-hover:translate-x-0.5 transition-transform duration-200" />
          </button>
        </div>

        <div className="relative flex flex-wrap items-center justify-center gap-5 sm:gap-6 mt-12">
          {[
            { icon: Clock, label: '< 60 Sekunden' },
            { icon: UserX, label: 'Keine Registrierung' },
            { icon: Flag, label: 'Made in Germany' },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2 text-sm text-[#86868b] font-body">
              <Icon size={15} className="flex-shrink-0" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Stat banner */}
      <div className="bg-[#1d1d1f] text-white rounded-3xl px-8 py-7 sm:py-8 text-center mb-20">
        <p className="font-heading text-lg sm:text-xl font-semibold leading-snug">
          {de.landing.statBanner}
        </p>
      </div>

      {/* How it works */}
      <section className="mb-20">
        <h3 className="font-heading text-3xl sm:text-4xl font-bold text-[#1d1d1f] text-center mb-10">
          {de.landing.howTitle}
        </h3>
        <div className="grid sm:grid-cols-3 gap-5">
          {de.landing.steps.map((step, i) => {
            const Icon = STEP_ICONS[i];
            return (
              <div key={step.title} className="bg-[#f5f5f7] rounded-3xl p-7">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center justify-center w-11 h-11 rounded-2xl bg-[#0071e3]/10 text-[#0071e3]">
                    <Icon size={20} />
                  </div>
                  <span className="font-heading text-4xl font-extrabold text-[#d2d2d7]">{i + 1}</span>
                </div>
                <h4 className="font-heading font-bold text-[#1d1d1f] mb-2">{step.title}</h4>
                <p className="text-sm text-[#86868b] font-body leading-relaxed">{step.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing */}
      <section className="mb-20">
        <h3 className="font-heading text-3xl sm:text-4xl font-bold text-[#1d1d1f] text-center mb-10">
          {de.landing.pricingTitle}
        </h3>
        <div className="grid sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
          <div className="bg-[#f5f5f7] rounded-3xl p-8">
            <h4 className="font-heading font-bold text-[#1d1d1f] mb-1">{de.landing.freeTier.name}</h4>
            <p className="font-heading text-4xl font-extrabold text-[#1d1d1f] mb-5">{de.landing.freeTier.price}</p>
            <ul className="space-y-2.5">
              {de.landing.freeTier.bullets.map(b => (
                <li key={b} className="flex items-start gap-2.5 text-sm font-body text-[#1d1d1f]/75">
                  <Check size={15} className="text-[#86868b] mt-0.5 flex-shrink-0" strokeWidth={3} />
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative bg-[#1d1d1f] text-white rounded-3xl p-8 shadow-2xl shadow-[#1d1d1f]/20 overflow-hidden">
            <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#0071e3]/30 blur-3xl pointer-events-none" aria-hidden="true" />
            <div className="relative">
              <div className="flex items-center justify-between mb-1">
                <h4 className="font-heading font-bold">{de.landing.paidTier.name}</h4>
                <span className="text-[11px] font-body font-semibold uppercase tracking-wider bg-[#0071e3] px-2.5 py-1 rounded-full">
                  {de.landing.paidTier.badge}
                </span>
              </div>
              <p className="font-heading text-4xl font-extrabold mb-5">{de.landing.paidTier.price}</p>
              <ul className="space-y-2.5">
                {de.landing.paidTier.bullets.map(b => (
                  <li key={b} className="flex items-start gap-2.5 text-sm font-body text-white/85">
                    <Check size={15} className="text-[#30d158] mt-0.5 flex-shrink-0" strokeWidth={3} />
                    {b}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <p className="text-center mt-8">
          <button onClick={onStart}
            className="inline-flex items-center gap-2 text-[#0071e3] hover:text-[#0077ed] font-heading font-bold cursor-pointer transition-colors">
            {de.app.ctaButton}
            <ArrowRight size={16} />
          </button>
        </p>
      </section>

      {/* FAQ */}
      <section className="max-w-2xl mx-auto mb-10">
        <h3 className="font-heading text-3xl sm:text-4xl font-bold text-[#1d1d1f] text-center mb-10">
          {de.landing.faqTitle}
        </h3>
        <div className="space-y-3">
          {de.landing.faq.map(({ q, a }) => (
            <details key={q} className="group bg-[#f5f5f7] rounded-2xl px-6 py-5 open:bg-white open:border open:border-[#d2d2d7] transition-all">
              <summary className="flex items-center justify-between gap-3 cursor-pointer list-none font-heading font-semibold text-sm text-[#1d1d1f] [&::-webkit-details-marker]:hidden">
                {q}
                <ChevronDown size={16} className="text-[#86868b] flex-shrink-0 group-open:rotate-180 transition-transform duration-200" />
              </summary>
              <p className="text-sm text-[#86868b] font-body leading-relaxed mt-3">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
