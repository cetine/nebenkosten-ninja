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
                  Angaben gemäß § 5 TMG / § 5 DDG<br /><br />
                  Enver Cetin<br />
                  Lärchenstraße 20C<br />
                  84435 Lengdorf<br />
                  Deutschland<br /><br />
                  <strong>Kontakt</strong><br />
                  E-Mail: kontakt@nebenkosten-ninja.de<br /><br />
                  <strong>Umsatzsteuer</strong><br />
                  Kleinunternehmer gemäß § 19 UStG — es wird keine Umsatzsteuer ausgewiesen.<br /><br />
                  <strong>Verantwortlich für den Inhalt gemäß § 18 Abs. 2 MStV</strong><br />
                  Enver Cetin (Anschrift wie oben)<br /><br />
                  <strong>EU-Streitschlichtung</strong><br />
                  Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit:{' '}
                  <a className="underline hover:text-[#1d1d1f]" href="https://ec.europa.eu/consumers/odr/" target="_blank" rel="noopener noreferrer">
                    ec.europa.eu/consumers/odr
                  </a>. Unsere E-Mail-Adresse finden Sie oben.<br /><br />
                  <strong>Verbraucherstreitbeilegung</strong><br />
                  Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
                  Verbraucherschlichtungsstelle teilzunehmen.
                </p>
              </LegalSection>
              <LegalSection title="Datenschutz">
                <p>
                  <strong>Verantwortlicher</strong><br />
                  Enver Cetin, Lärchenstraße 20C, 84435 Lengdorf, kontakt@nebenkosten-ninja.de<br /><br />
                  <strong>Analyse Ihrer Abrechnung</strong><br />
                  Die Prüfung Ihrer Nebenkostenabrechnung erfolgt vollständig in Ihrem Browser — auch die
                  PDF-Texterkennung. Hochgeladene Dateien und eingegebene Daten werden zu keinem Zeitpunkt
                  an unsere Server übertragen oder von uns gespeichert; wir können technisch nicht auf sie
                  zugreifen. Rechtsgrundlage für diese Verarbeitung ist Ihr berechtigtes Interesse an der
                  Nutzung des Tools bzw. die Erfüllung des Nutzungsvertrags (Art. 6 Abs. 1 lit. b, f DSGVO).<br /><br />
                  <strong>Zahlungsabwicklung</strong><br />
                  Beim Kauf des Komplett-Reports verarbeitet Stripe Payments Europe, Ltd. Ihre Zahlungsdaten
                  (u. a. Name, Zahlungsmittel, Transaktionsdaten) zur Vertragserfüllung (Art. 6 Abs. 1 lit. b
                  DSGVO). Es gilt die Datenschutzerklärung von Stripe:{' '}
                  <a className="underline hover:text-[#1d1d1f]" href="https://stripe.com/de/privacy" target="_blank" rel="noopener noreferrer">
                    stripe.com/de/privacy
                  </a>.<br /><br />
                  <strong>Reichweitenmessung</strong><br />
                  Wir nutzen Vercel Web Analytics zur anonymen, aggregierten Reichweitenmessung. Der Dienst
                  arbeitet ohne Cookies und ohne personenbezogene Kennungen (keine IP-Speicherung, kein
                  Fingerprinting); ein Personenbezug lässt sich daraus nicht herstellen (Art. 6 Abs. 1 lit. f
                  DSGVO, berechtigtes Interesse an der Reichweitenanalyse).<br /><br />
                  <strong>Hosting</strong><br />
                  Diese Website wird bei Vercel Inc. gehostet; beim Seitenaufruf verarbeitet Vercel technisch
                  notwendige Server-Logdaten (u. a. IP-Adresse, Zeitpunkt) zur Auslieferung der Seite und
                  Absicherung des Betriebs (Art. 6 Abs. 1 lit. f DSGVO).<br /><br />
                  <strong>Ihre Rechte</strong><br />
                  Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
                  Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO) sowie das Recht auf Beschwerde bei
                  einer Aufsichtsbehörde.
                </p>
              </LegalSection>
              <LegalSection title="AGB">
                <p>
                  <strong>§ 1 Geltungsbereich</strong><br />
                  Diese Bedingungen gelten für Verträge zwischen Enver Cetin (Anbieter) und Nutzern über
                  nebenkosten-ninja.vercel.app. Abweichende Bedingungen des Nutzers werden nicht anerkannt,
                  es sei denn, der Anbieter stimmt ihrer Geltung ausdrücklich schriftlich zu.<br /><br />
                  <strong>§ 2 Leistungsbeschreibung</strong><br />
                  Der Schnell-Check ist eine automatisierte, regelbasierte Prüfung Ihrer Nebenkostenabrechnung
                  anhand gesetzlich definierter Kriterien (u. a. § 2 BetrKV, § 556 BGB, HeizkostenV,
                  CO2KostAufG) sowie ein Abgleich mit dem Betriebskostenspiegel des Deutschen Mieterbunds. Die
                  Prüfung erfolgt nach festen, nachvollziehbaren Regeln — nicht durch individuelle
                  KI-Bewertung des Einzelfalls. Der kostenpflichtige Komplett-Report enthält zusätzlich alle
                  Einzelbefunde im Detail sowie eine Musterformulierung für ein Widerspruchsschreiben.
                  <strong> Die Nutzung stellt keine Rechtsberatung im Sinne des Rechtsdienstleistungsgesetzes
                  (RDG) dar</strong> und ersetzt keine anwaltliche oder mietvereinsseitige Beratung im
                  Einzelfall.<br /><br />
                  <strong>§ 3 Vertragsschluss</strong><br />
                  Der Schnell-Check ist unentgeltlich nutzbar. Der Vertrag über den Komplett-Report kommt mit
                  erfolgreicher Zahlungsbestätigung durch Stripe zustande.<br /><br />
                  <strong>§ 4 Preise und Zahlung</strong><br />
                  Der jeweils angezeigte Preis ist ein Endpreis. Als Kleinunternehmer im Sinne von § 19 UStG
                  wird keine Umsatzsteuer ausgewiesen. Die Zahlung erfolgt ausschließlich über Stripe. Die
                  Freischaltung des Komplett-Reports erfolgt unmittelbar nach erfolgreicher
                  Zahlungsbestätigung.<br /><br />
                  <strong>§ 5 Widerrufsrecht</strong><br />
                  Verbrauchern steht grundsätzlich ein 14-tägiges Widerrufsrecht zu. Da es sich beim
                  Komplett-Report um einen digitalen Inhalt handelt, der nicht auf einem körperlichen
                  Datenträger geliefert wird, <strong>erlischt das Widerrufsrecht</strong>, wenn Sie
                  ausdrücklich zustimmen, dass mit der Ausführung vor Ablauf der Widerrufsfrist begonnen
                  wird, und Sie bestätigen, dass Sie dadurch Ihr Widerrufsrecht verlieren (§ 356 Abs. 5 BGB).
                  Diese Zustimmung holen wir vor jedem Kauf im Stripe-Checkout ausdrücklich ein. Unabhängig
                  davon gewähren wir freiwillig eine 14-tägige Geld-zurück-Garantie.<br /><br />
                  <strong>§ 6 Datenverarbeitung</strong><br />
                  Die Analyse Ihrer Abrechnung findet ausschließlich lokal in Ihrem Browser statt; wir
                  speichern oder übertragen Ihre Abrechnungsdaten nicht. Details siehe Datenschutzerklärung.<br /><br />
                  <strong>§ 7 Haftung</strong><br />
                  Die Ergebnisse des Schnell-Checks und des Komplett-Reports sind eine automatisierte
                  Ersteinschätzung ohne Anspruch auf Vollständigkeit oder rechtliche Richtigkeit im
                  Einzelfall. Der Anbieter haftet nicht für Schäden, die durch die Nutzung der Ergebnisse
                  ohne zusätzliche rechtliche Beratung entstehen. Für Vorsatz, grobe Fahrlässigkeit sowie
                  Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit gilt diese
                  Beschränkung nicht.<br /><br />
                  <strong>§ 8 Schlussbestimmungen</strong><br />
                  Es gilt deutsches Recht. Gerichtsstand für Kaufleute und juristische Personen des
                  öffentlichen Rechts ist München.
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
