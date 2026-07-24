import { de } from '../i18n/de';

/** Rein typografische Wortmarke, kein Glyph-Kasten */
function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`font-heading font-extrabold tracking-[-0.03em] text-ink ${className}`}>
      Nebenkosten<span className="text-green"> Ninja</span>
    </span>
  );
}

function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="inline-block">
      <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint hover:text-ink transition-colors duration-150">
        {title}
      </summary>
      <div className="mt-3 mb-4 max-w-xl text-left text-xs text-ink-faint font-body leading-relaxed">{children}</div>
    </details>
  );
}

const RATGEBER_LINKS = [
  { href: '/ratgeber/nebenkostenabrechnung-pruefen', label: 'Abrechnung prüfen' },
  { href: '/ratgeber/nebenkostenabrechnung-frist', label: 'Fristen (§556 BGB)' },
  { href: '/ratgeber/nicht-umlagefaehige-nebenkosten', label: 'Nicht umlagefähige Kosten' },
  { href: '/ratgeber/nebenkosten-pro-qm', label: 'Nebenkosten pro m²' },
  { href: '/ratgeber/widerspruch-nebenkostenabrechnung', label: 'Widerspruch einlegen' },
];

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <header className="bg-paper/95 backdrop-blur border-b border-line py-3.5 px-6 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <a href="/" className="text-[19px] leading-none"><Wordmark /></a>
          <span className="hidden sm:block font-mono text-[11px] text-ink-faint uppercase tracking-wider">
            {de.app.subtitle}
          </span>
        </div>
      </header>

      <main className="flex-1 py-10 sm:py-14 px-5 sm:px-6">
        <div className="max-w-5xl mx-auto">
          {children}
        </div>
      </main>

      {/* Kolophon: ein dichter typografischer Abschluss statt Link-Spalten */}
      <footer className="border-t border-line py-10 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 pb-5 border-b border-line">
            <span className="text-[17px]"><Wordmark /></span>
            <span className="font-mono text-[11px] text-ink-faint">
              Prüfung im Browser · keine Rechtsberatung · 14 Tage Geld-zurück
            </span>
          </div>

          <div className="pt-5 space-y-4 text-xs text-ink-faint font-body leading-relaxed">
            <p className="max-w-3xl">
              Nebenkosten Ninja prüft Nebenkostenabrechnungen regelbasiert gegen §2 BetrKV, §556 BGB,
              die HeizkostenV, das CO2KostAufG, die TKG-Novelle 2024 und den Betriebskostenspiegel des
              Deutschen Mieterbunds (DMB). {de.app.disclaimer}
            </p>

            <p className="max-w-3xl">
              <a className="font-mono text-[11px] uppercase tracking-[0.08em] hover:text-ink transition-colors duration-150" href="/ratgeber/">Ratgeber</a>{': '}
              {RATGEBER_LINKS.map(link => (
                <span key={link.href}>
                  <a className="underline decoration-line underline-offset-2 hover:text-ink hover:decoration-ink transition-colors duration-150" href={link.href}>
                    {link.label}
                  </a>
                  {' · '}
                </span>
              ))}
              <a className="underline decoration-line underline-offset-2 hover:text-ink hover:decoration-ink transition-colors duration-150" href="/ratgeber/">
                alle Artikel
              </a>
            </p>

            <div className="flex flex-wrap gap-x-6 gap-y-1">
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
                  Kleinunternehmer gemäß § 19 UStG – es wird keine Umsatzsteuer ausgewiesen.<br /><br />
                  <strong>Verantwortlich für den Inhalt gemäß § 18 Abs. 2 MStV</strong><br />
                  Enver Cetin (Anschrift wie oben)<br /><br />
                  <strong>EU-Streitschlichtung</strong><br />
                  Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS) bereit:{' '}
                  <a className="underline hover:text-ink" href="https://ec.europa.eu/consumers/odr/" target="_blank" rel="noopener noreferrer">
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
                  Die Prüfung Ihrer Nebenkostenabrechnung erfolgt vollständig in Ihrem Browser – auch die
                  PDF-Texterkennung. Hochgeladene Dateien und eingegebene Daten werden zu keinem Zeitpunkt
                  an unsere Server übertragen oder von uns gespeichert; wir können technisch nicht auf sie
                  zugreifen. Rechtsgrundlage für diese Verarbeitung ist Ihr berechtigtes Interesse an der
                  Nutzung des Tools bzw. die Erfüllung des Nutzungsvertrags (Art. 6 Abs. 1 lit. b, f DSGVO).<br /><br />
                  <strong>Zahlungsabwicklung</strong><br />
                  Beim Kauf des Komplett-Reports verarbeitet Stripe Payments Europe, Ltd. Ihre Zahlungsdaten
                  (u. a. Name, Zahlungsmittel, Transaktionsdaten) zur Vertragserfüllung (Art. 6 Abs. 1 lit. b
                  DSGVO). Es gilt die Datenschutzerklärung von Stripe:{' '}
                  <a className="underline hover:text-ink" href="https://stripe.com/de/privacy" target="_blank" rel="noopener noreferrer">
                    stripe.com/de/privacy
                  </a>.<br /><br />
                  <strong>Optionale KI-Auswertung</strong><br />
                  An zwei Stellen können Sie ausdrücklich eine KI-Auswertung starten (Einwilligung
                  per Klick, Art. 6 Abs. 1 lit. a DSGVO): (1) bei einer gescannten Abrechnung, deren
                  Positionen sich nicht automatisch zuordnen lassen, zur Erkennung der Positionen aus
                  dem erkannten Text, und (2) im Komplett-Report zur verständlichen Ausformulierung
                  Ihrer Befunde. In beiden Fällen übertragen wir den betreffenden Text einmalig
                  verschlüsselt an OpenAI, L.L.C. (USA). OpenAI verarbeitet die Daten als
                  Auftragsverarbeiter und verwendet über die API übermittelte Daten nicht zum
                  Training seiner Modelle; die Übermittlung ist durch EU-Standardvertragsklauseln
                  abgesichert. Wir selbst speichern die übertragenen Inhalte nicht. Die Einwilligung
                  ist freiwillig und jederzeit mit Wirkung für die Zukunft widerrufbar; Prüfung und
                  Report funktionieren auch vollständig ohne KI.<br /><br />
                  <strong>Reichweitenmessung</strong><br />
                  Wir nutzen Vercel Web Analytics zur anonymen, aggregierten Reichweitenmessung. Der Dienst
                  arbeitet ohne Cookies und ohne personenbezogene Kennungen (keine IP-Speicherung, kein
                  Fingerprinting); ein Personenbezug lässt sich daraus nicht herstellen (Art. 6 Abs. 1 lit. f
                  DSGVO, berechtigtes Interesse an der Reichweitenanalyse).<br /><br />
                  <strong>Anonyme Nutzungs- und Fehlerstatistik</strong><br />
                  Zur Verbesserung und Stabilisierung des Dienstes erfassen wir anonyme Nutzungsereignisse
                  (z. B. Start der Prüfung, Anzeige des Ergebnisses, Aufruf der Kaufseite) sowie technische
                  Fehlermeldungen. Dabei speichern wir keine Inhalte Ihrer Abrechnung und keine Beträge,
                  Namen oder Adressen, sondern ausschließlich anonyme Zähler mit einer zufälligen, nicht
                  personenbezogenen Besuchskennung und unkritische technische Angaben (etwa Anzahl der
                  Positionen, grober Ergebnisbereich, Geräteklasse, Fehlertyp). Ein Personenbezug lässt sich
                  daraus nicht herstellen. Die Speicherung erfolgt bei der Supabase Inc. in einer Region
                  innerhalb der Europäischen Union; Supabase verarbeitet die Daten als Auftragsverarbeiter
                  auf Grundlage eines Auftragsverarbeitungsvertrags (Art. 28 DSGVO). Rechtsgrundlage ist
                  unser berechtigtes Interesse an Reichweitenmessung, Betriebsstabilität und Fehleranalyse
                  (Art. 6 Abs. 1 lit. f DSGVO).<br /><br />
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
                  nebenkosten-ninja.de. Abweichende Bedingungen des Nutzers werden nicht anerkannt,
                  es sei denn, der Anbieter stimmt ihrer Geltung ausdrücklich schriftlich zu.<br /><br />
                  <strong>§ 2 Leistungsbeschreibung</strong><br />
                  Der Schnell-Check ist eine automatisierte, regelbasierte Prüfung Ihrer Nebenkostenabrechnung
                  anhand gesetzlich definierter Kriterien (u. a. § 2 BetrKV, § 556 BGB, HeizkostenV,
                  CO2KostAufG) sowie ein Abgleich mit dem Betriebskostenspiegel des Deutschen Mieterbunds. Die
                  Prüfung erfolgt nach festen, nachvollziehbaren Regeln – nicht durch individuelle
                  KI-Bewertung des Einzelfalls. Der kostenpflichtige Komplett-Report enthält zusätzlich alle
                  Einzelbefunde im Detail sowie eine Musterformulierung für ein Widerspruchsschreiben.
                  Auf Wunsch können die regelbasiert festgestellten Befunde im Komplett-Report durch ein
                  KI-Sprachmodell verständlich ausformuliert werden (nur mit ausdrücklicher Einwilligung,
                  siehe Datenschutzerklärung); die Prüfung und Einordnung selbst bleibt dabei regelbasiert.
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
        </div>
      </footer>
    </div>
  );
}
