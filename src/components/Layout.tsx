import { de } from '../i18n/de';
import { ShieldCheck, Shield, Globe, Zap } from 'lucide-react';

function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="text-xs text-[#86868b] font-body">
      <summary className="cursor-pointer hover:text-[#1d1d1f] transition-colors inline-block">{title}</summary>
      <div className="mt-2 max-w-xl mx-auto text-left leading-relaxed">{children}</div>
    </details>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white flex flex-col relative overflow-hidden">
      <div
        className="absolute top-32 -left-40 w-[500px] h-[500px] rounded-full bg-blue-400/[0.04] blur-3xl animate-[float_20s_ease-in-out_infinite] pointer-events-none"
        aria-hidden="true"
      />
      <div
        className="absolute top-[60%] -right-32 w-[400px] h-[400px] rounded-full bg-emerald-400/[0.03] blur-3xl animate-[float_20s_ease-in-out_infinite_-7s] pointer-events-none"
        aria-hidden="true"
      />

      <header className="bg-white/90 backdrop-blur border-b border-[#d2d2d7]/60 py-4 px-6 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex items-center gap-2.5">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-[#1d1d1f] text-lg" role="img" aria-label="Ninja">
            🥷
          </div>
          <div>
            <h1 className="text-lg font-heading font-extrabold text-[#1d1d1f] leading-tight tracking-tight">
              {de.app.title}
            </h1>
            <p className="text-xs text-[#86868b] font-body leading-tight">
              {de.app.subtitle}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 py-16 px-5 sm:px-6 relative z-10">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>

      <footer className="border-t border-[#d2d2d7]/60 py-8 px-6 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 mb-5">
            <div className="flex items-center gap-1.5 text-xs text-[#86868b] font-body">
              <Shield size={14} strokeWidth={2} />
              <span>Analyse läuft im Browser</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#86868b] font-body">
              <ShieldCheck size={14} strokeWidth={2} />
              <span>Keine Rechtsberatung</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#86868b] font-body">
              <Globe size={14} strokeWidth={2} />
              <span>Made in Germany</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#86868b] font-body">
              <Zap size={14} strokeWidth={2} />
              <span>Schnell-Check kostenlos</span>
            </div>
          </div>
          <p className="text-xs text-[#86868b] text-center font-body leading-relaxed mb-5">
            {de.app.disclaimer}
          </p>
          <div className="flex items-start justify-center gap-8 text-center">
            <LegalSection title="Impressum">
              <p>
                [Vor- und Nachname des Betreibers]<br />
                [Straße und Hausnummer]<br />
                [PLZ und Ort]<br />
                E-Mail: [kontakt@nebenkosten-ninja.de]<br />
                USt-IdNr.: [falls vorhanden] — Kleinunternehmer gem. §19 UStG: [falls zutreffend]
              </p>
            </LegalSection>
            <LegalSection title="Datenschutz">
              <p>
                Die Analyse Ihrer Nebenkostenabrechnung erfolgt vollständig lokal in Ihrem Browser.
                Hochgeladene PDFs und eingegebene Daten werden nicht an unsere Server übertragen oder gespeichert.
                Bei Kauf des Komplett-Reports erfolgt die Zahlungsabwicklung über Stripe Payments Europe Ltd.;
                dabei verarbeitet Stripe Ihre Zahlungsdaten gemäß eigener Datenschutzerklärung.
                Verantwortlicher: [Name, Anschrift, E-Mail]. Es gelten die Rechte gem. Art. 15–21 DSGVO.
              </p>
            </LegalSection>
          </div>
        </div>
      </footer>
    </div>
  );
}
