import { de } from '../i18n/de';

/** Wordmark: a § glyph cut by a diagonal slash — the ninja cut through the paragraph */
function LogoMark() {
  return (
    <svg viewBox="0 0 32 32" className="w-9 h-9" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#1d1d1f" />
      <text x="16" y="22.5" textAnchor="middle" fontSize="17" fontWeight="600" fill="#faf9f6" fontFamily="Georgia, serif">§</text>
      <line x1="7" y1="26" x2="25" y2="6" stroke="#2eb872" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="text-xs text-[#75736c] font-body">
      <summary className="cursor-pointer hover:text-[#1d1d1f] transition-colors inline-block font-medium">{title}</summary>
      <div className="mt-2 max-w-xl text-left leading-relaxed">{children}</div>
    </details>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#faf9f6] flex flex-col">
      <header className="bg-[#faf9f6]/95 backdrop-blur border-b border-[#ddd9cd] py-3.5 px-6 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <LogoMark />
          <div>
            <h1 className="text-lg font-heading font-semibold text-[#1d1d1f] leading-tight tracking-tight">
              {de.app.title}
            </h1>
            <p className="text-xs text-[#75736c] font-body leading-tight">
              {de.app.subtitle}
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 py-10 sm:py-14 px-5 sm:px-6">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>

      <footer className="border-t border-[#ddd9cd] py-10 px-6 bg-[#f1efe9]">
        <div className="max-w-5xl mx-auto">
          <div className="grid sm:grid-cols-[1.2fr_1fr_1fr_1fr] gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <LogoMark />
                <span className="font-heading font-semibold text-[#1d1d1f]">{de.app.title}</span>
              </div>
              <p className="text-xs text-[#75736c] font-body leading-relaxed max-w-xs">
                {de.app.disclaimer}
              </p>
            </div>
            <nav className="text-xs text-[#75736c] font-body leading-relaxed" aria-label="Ratgeber">
              <p className="font-semibold text-[#1d1d1f] mb-2">Ratgeber</p>
              <ul className="space-y-1.5">
                <li><a className="hover:text-[#1d1d1f] transition-colors" href="/ratgeber/nebenkostenabrechnung-pruefen">Abrechnung prüfen: Anleitung</a></li>
                <li><a className="hover:text-[#1d1d1f] transition-colors" href="/ratgeber/nebenkostenabrechnung-frist">Fristen (§556 BGB)</a></li>
                <li><a className="hover:text-[#1d1d1f] transition-colors" href="/ratgeber/nicht-umlagefaehige-nebenkosten">Nicht umlagefähige Kosten</a></li>
                <li><a className="hover:text-[#1d1d1f] transition-colors" href="/ratgeber/nebenkosten-pro-qm">Nebenkosten pro m² (2024)</a></li>
                <li><a className="hover:text-[#1d1d1f] transition-colors" href="/ratgeber/widerspruch-nebenkostenabrechnung">Widerspruch einlegen</a></li>
              </ul>
            </nav>
            <div className="text-xs text-[#75736c] font-body leading-relaxed">
              <p className="font-semibold text-[#1d1d1f] mb-2">Datengrundlage</p>
              <p>
                Betriebskostenspiegel des Deutschen Mieterbunds (DMB) ·
                Betriebskostenverordnung (BetrKV) · §§ 556, 259 BGB ·
                TKG-Novelle 2024
              </p>
            </div>
            <div className="space-y-2.5">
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
          <p className="text-xs text-[#75736c] font-body border-t border-[#ddd9cd] pt-5">
            Analyse läuft im Browser · Keine Rechtsberatung · Schnell-Check kostenlos · 14 Tage Geld-zurück
          </p>
        </div>
      </footer>
    </div>
  );
}
