/**
 * Die vier Pflicht-Rechtstexte als Daten — einzige Quelle der Wahrheit.
 * Gerendert werden sie von scripts/generate-kostenarten.mjs zu statischem
 * HTML unter /impressum, /datenschutz, /agb und /widerruf. Bewusst reines
 * HTML statt JSX: ein Crawler ohne JavaScript muss den Text sehen (§ 5 DDG).
 */

export type LegalSlug = 'impressum' | 'datenschutz' | 'agb' | 'widerruf';

export type LegalDocument = {
  slug: LegalSlug;
  title: string;
  metaDescription: string;
  bodyHtml: string;
};

/**
 * Name des Stripe-Accounts, den Nebenkosten-Ninja und Vertragsklar gemeinsam
 * nutzen. Erscheint deshalb auf Kontoauszug und Zahlungsbestätigung als
 * Absender — keine Dachmarke, sondern der tatsächliche Account-Name.
 */
export const PAYMENT_ACCOUNT_BRAND = 'Vertragsklar';

const IMPRESSUM = `
<h2>Angaben gemäß § 5 DDG</h2>
<p>
  Enver Cetin<br />
  Lärchenstraße 20C<br />
  84435 Lengdorf<br />
  Deutschland
</p>
<p>
  Nebenkosten-Ninja wird von Enver Cetin betrieben, der unter derselben Firmierung
  auch das Schwesterprodukt Vertragsklar anbietet. Beide nutzen dasselbe
  Stripe-Konto — deshalb kann auf Ihrem Kontoauszug und in der Zahlungsbestätigung
  ${PAYMENT_ACCOUNT_BRAND} als Absender stehen. Vertragspartner bleibt in jedem Fall
  Enver Cetin.
</p>
<h3>Kontakt</h3>
<p>E-Mail: <a href="mailto:kontakt@nebenkosten-ninja.de">kontakt@nebenkosten-ninja.de</a></p>
<h3>Umsatzsteuer</h3>
<p>Kleinunternehmer gemäß § 19 UStG – es wird keine Umsatzsteuer ausgewiesen.</p>
<h3>Verantwortlich für den Inhalt gemäß § 18 Abs. 2 MStV</h3>
<p>Enver Cetin (Anschrift wie oben)</p>
<h3>Verbraucherstreitbeilegung</h3>
<p>
  Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
  Verbraucherschlichtungsstelle teilzunehmen.
</p>
`.trim();

const DATENSCHUTZ = `
<h3>Verantwortlicher</h3>
<p>Enver Cetin, Lärchenstraße 20C, 84435 Lengdorf, kontakt@nebenkosten-ninja.de</p>
<h3>Analyse Ihrer Abrechnung</h3>
<p>
  Die Prüfung Ihrer Nebenkostenabrechnung – Regel-Engine, Berechnung, die reguläre
  PDF-Texterkennung, der Tabellen-Import (Excel/CSV) und die On-Device-Texterkennung
  (OCR) bei gescannten Abrechnungen – erfolgt vollständig in Ihrem Browser. Hochgeladene
  Dateien und eingegebene Daten werden dafür nicht an unsere Server übertragen oder von
  uns gespeichert. Eine Ausnahme bilden zwei ausdrücklich einwilligungspflichtige
  KI-Funktionen, die den betreffenden Text bzw. ein von Ihnen hochgeladenes Foto an
  unseren KI-Dienstleister übertragen; siehe „Optionale KI-Auswertung“ unten.
  Rechtsgrundlage für die browserseitige Verarbeitung ist Ihr berechtigtes Interesse
  an der Nutzung des Tools bzw. die Erfüllung des Nutzungsvertrags (Art. 6 Abs. 1 lit. b, f
  DSGVO).
</p>
<h3>Zahlungsabwicklung</h3>
<p>
  Beim Kauf des Komplett-Reports verarbeitet Stripe Payments Europe, Ltd. Ihre Zahlungsdaten
  (u. a. Name, Zahlungsmittel, Transaktionsdaten) zur Vertragserfüllung (Art. 6 Abs. 1 lit. b
  DSGVO). Es gilt die Datenschutzerklärung von Stripe:
  <a href="https://stripe.com/de/privacy" target="_blank" rel="noopener noreferrer">stripe.com/de/privacy</a>.
</p>
<h3>Zahlungsdienstleister und Absender</h3>
<p>
  Auf Ihrem Kontoauszug und in der Zahlungsbestätigung von Stripe kann als Absender
  ${PAYMENT_ACCOUNT_BRAND} erscheinen: Enver Cetin nutzt für Nebenkosten-Ninja
  dasselbe Stripe-Konto wie für sein Schwesterprodukt Vertragsklar (siehe Impressum).
  An Ihrer Vertragspartnerin bzw. Ihrem Vertragspartner ändert das nichts:
  Vertragspartner bleibt Enver Cetin.
</p>
<h3>Optionale KI-Auswertung</h3>
<p>
  An zwei Stellen können Sie ausdrücklich eine KI-Auswertung starten (Einwilligung
  per Klick, Art. 6 Abs. 1 lit. a DSGVO): (1) zur Erkennung der Kostenpositionen –
  entweder aus dem Text einer gescannten Abrechnung, deren Positionen sich nicht
  automatisch zuordnen lassen, oder aus einem von Ihnen hochgeladenen Foto Ihrer
  Abrechnung –, und (2) im Komplett-Report zur verständlichen Ausformulierung
  Ihrer Befunde. In allen Fällen übertragen wir den betreffenden Text bzw. das Foto
  einmalig verschlüsselt an OpenAI, L.L.C. (USA). OpenAI verarbeitet die Daten als
  Auftragsverarbeiter und nutzt über die API übermittelte Inhalte nicht zum Training
  seiner Modelle; die Übermittlung ist durch EU-Standardvertragsklauseln abgesichert.
  Wir selbst speichern die übertragenen Inhalte nicht. Die Einwilligung ist freiwillig
  und jederzeit mit Wirkung für die Zukunft widerrufbar; Prüfung und Report
  funktionieren auch vollständig ohne KI.
</p>
<h3>Reichweitenmessung</h3>
<p>
  Wir nutzen Vercel Web Analytics zur anonymen, aggregierten Reichweitenmessung. Der Dienst
  arbeitet ohne Cookies und ohne personenbezogene Kennungen (keine IP-Speicherung, kein
  Fingerprinting); ein Personenbezug lässt sich daraus nicht herstellen (Art. 6 Abs. 1 lit. f
  DSGVO, berechtigtes Interesse an der Reichweitenanalyse).
</p>
<h3>Anonyme Nutzungs- und Fehlerstatistik</h3>
<p>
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
  (Art. 6 Abs. 1 lit. f DSGVO).
</p>
<h3>Missbrauchsschutz (Rate Limiting)</h3>
<p>
  Um automatisierte Massenanfragen und Missbrauch unserer kostenlosen und kostenpflichtigen
  Funktionen zu begrenzen, bilden wir aus Ihrer IP-Adresse und einem geheimen, serverseitigen
  Zusatzwert (Salt) eine Prüfsumme (Hash) und speichern nur diese – nicht die IP-Adresse
  selbst. Aus der Prüfsumme lässt sich Ihre IP-Adresse nicht zurückrechnen. Sie dient
  ausschließlich dazu, ungewöhnlich viele Anfragen von derselben Quelle innerhalb kurzer Zeit
  zu erkennen und zu begrenzen, und wird spätestens nach zwei Tagen automatisch gelöscht. Die
  Speicherung erfolgt bei der Supabase Inc. unter denselben Bedingungen wie im Abschnitt
  „Anonyme Nutzungs- und Fehlerstatistik" beschrieben. Rechtsgrundlage ist unser berechtigtes
  Interesse an einem stabilen, missbrauchsfreien Betrieb (Art. 6 Abs. 1 lit. f DSGVO).
</p>
<h3>Hosting</h3>
<p>
  Diese Website wird bei Vercel Inc. gehostet; beim Seitenaufruf verarbeitet Vercel technisch
  notwendige Server-Logdaten (u. a. IP-Adresse, Zeitpunkt) zur Auslieferung der Seite und
  Absicherung des Betriebs (Art. 6 Abs. 1 lit. f DSGVO).
</p>
<h3>Ihre Rechte</h3>
<p>
  Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung,
  Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO) sowie das Recht auf Beschwerde bei
  einer Aufsichtsbehörde.
</p>
`.trim();

const AGB = `
<h3>§ 1 Geltungsbereich</h3>
<p>
  Diese Bedingungen gelten für Verträge zwischen Enver Cetin (Anbieter) und Nutzern über
  nebenkosten-ninja.de. Abweichende Bedingungen des Nutzers werden nicht anerkannt,
  es sei denn, der Anbieter stimmt ihrer Geltung ausdrücklich schriftlich zu.
</p>
<h3>§ 2 Leistungsbeschreibung</h3>
<p>
  Der Schnell-Check ist eine automatisierte, regelbasierte Prüfung Ihrer Nebenkostenabrechnung
  anhand gesetzlich definierter Kriterien (u. a. § 2 BetrKV, § 556 BGB, HeizkostenV,
  CO2KostAufG) sowie ein Abgleich mit dem Betriebskostenspiegel des Deutschen Mieterbunds. Die
  Prüfung erfolgt nach festen, nachvollziehbaren Regeln – nicht durch individuelle
  KI-Bewertung des Einzelfalls. Der kostenpflichtige Komplett-Report enthält zusätzlich alle
  Einzelbefunde im Detail sowie eine Musterformulierung für ein Widerspruchsschreiben.
  <strong>Gegenstand des Vertrages ist die einmalige Bereitstellung des Komplett-Reports zu
  einer Auswertung, nicht ein dauerhafter Zugang.</strong> Der Report steht zur Ansicht, zum
  Kopieren und zum Herunterladen bereit, solange der Browser-Tab geöffnet bleibt, in dem er
  freigeschaltet wurde. Wird der Tab geschlossen oder soll zu einem späteren Zeitpunkt erneut
  ausgewertet werden, ist eine erneute Bestellung erforderlich; das gilt auch dann, wenn
  dieselbe Abrechnung erneut geprüft wird. Wir empfehlen deshalb, den Report und den
  Widerspruchsbrief unmittelbar nach der Freischaltung zu speichern.
  Auf Wunsch können die regelbasiert festgestellten Befunde im Komplett-Report durch ein
  KI-Sprachmodell verständlich ausformuliert werden (nur mit ausdrücklicher Einwilligung,
  siehe Datenschutzerklärung); die Prüfung und Einordnung selbst bleibt dabei regelbasiert.
  <strong>Die Nutzung stellt keine Rechtsberatung im Sinne des Rechtsdienstleistungsgesetzes
  (RDG) dar</strong> und ersetzt keine anwaltliche oder mietvereinsseitige Beratung im
  Einzelfall.
</p>
<h3>§ 3 Vertragsschluss</h3>
<p>
  Der Schnell-Check ist unentgeltlich nutzbar. Der Vertrag über den Komplett-Report kommt mit
  erfolgreicher Zahlungsbestätigung durch Stripe zustande.
</p>
<h3>§ 4 Preise und Zahlung</h3>
<p>
  Der jeweils angezeigte Preis ist ein Endpreis. Als Kleinunternehmer im Sinne von § 19 UStG
  wird keine Umsatzsteuer ausgewiesen. Die Zahlung erfolgt ausschließlich über Stripe. Die
  Freischaltung des Komplett-Reports erfolgt unmittelbar nach erfolgreicher
  Zahlungsbestätigung und gilt für die eine Auswertung, für die bezahlt wurde (§ 2). Jede
  weitere Auswertung ist eine eigene Bestellung zum jeweils angezeigten Preis.
</p>
<h3>§ 5 Widerrufsrecht</h3>
<p>
  Verbrauchern steht grundsätzlich ein 14-tägiges Widerrufsrecht zu. Da es sich beim
  Komplett-Report um einen digitalen Inhalt handelt, der nicht auf einem körperlichen
  Datenträger geliefert wird, <strong>erlischt das Widerrufsrecht</strong>, wenn Sie
  ausdrücklich zustimmen, dass mit der Ausführung vor Ablauf der Widerrufsfrist begonnen
  wird, und Sie gesondert bestätigen, dass Sie dadurch Ihr Widerrufsrecht verlieren
  (§ 356 Abs. 6 BGB). Beide Erklärungen holen wir vor jeder Zahlung über eine
  Pflicht-Checkbox auf unserer eigenen Bezahlseite ein – bevor Sie zur Zahlung bei Stripe
  weitergeleitet werden; ohne diese Bestätigung ist kein Kauf möglich. Die vollständige
  Widerrufsbelehrung samt Muster-Widerrufsformular finden Sie unter
  <a href="/widerruf">Widerrufsbelehrung</a>.
</p>
<h3>§ 6 Datenverarbeitung</h3>
<p>
  Die Analyse Ihrer Abrechnung – Regel-Engine, Berechnung, die reguläre PDF-Texterkennung,
  der Tabellen-Import und die On-Device-OCR bei gescannten Abrechnungen – findet lokal in
  Ihrem Browser statt; wir speichern oder übertragen Ihre Abrechnungsdaten dafür nicht. Nur
  bei den zwei ausdrücklich einwilligungspflichtigen KI-Funktionen (optionale KI-Erkennung,
  wenn die automatische Zuordnung scheitert oder Sie ein Foto hochladen, sowie optionale
  Ausformulierung im Komplett-Report) wird der betreffende Text bzw. das Foto einmalig an
  unseren KI-Dienstleister übertragen. Details siehe Datenschutzerklärung.
</p>
<h3>§ 7 Haftung</h3>
<p>
  Die Ergebnisse des Schnell-Checks und des Komplett-Reports sind eine automatisierte
  Ersteinschätzung ohne Anspruch auf Vollständigkeit oder rechtliche Richtigkeit im
  Einzelfall. Der Anbieter haftet nicht für Schäden, die durch die Nutzung der Ergebnisse
  ohne zusätzliche rechtliche Beratung entstehen. Für Vorsatz, grobe Fahrlässigkeit sowie
  Schäden aus der Verletzung des Lebens, des Körpers oder der Gesundheit gilt diese
  Beschränkung nicht.
</p>
<h3>§ 8 Schlussbestimmungen</h3>
<p>
  Es gilt deutsches Recht. Gerichtsstand für Kaufleute und juristische Personen des
  öffentlichen Rechts ist München.
</p>
`.trim();

const WIDERRUF = `
<h2>Widerrufsrecht für Verbraucher</h2>
<p>
  Verbraucher haben ein vierzehntägiges Widerrufsrecht. Verbraucher ist jede natürliche
  Person, die ein Rechtsgeschäft zu Zwecken abschließt, die überwiegend weder ihrer
  gewerblichen noch ihrer selbständigen beruflichen Tätigkeit zugerechnet werden können.
</p>
<h3>Widerrufsbelehrung</h3>
<p>
  Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu
  widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsschlusses.
</p>
<p>
  Um Ihr Widerrufsrecht auszuüben, müssen Sie uns
</p>
<p>
  Enver Cetin<br />
  Lärchenstraße 20C<br />
  84435 Lengdorf<br />
  Deutschland<br />
  E-Mail: <a href="mailto:kontakt@nebenkosten-ninja.de">kontakt@nebenkosten-ninja.de</a>
</p>
<p>
  mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine
  E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können
  dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben
  ist. Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die
  Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.
</p>
<h3>Folgen des Widerrufs</h3>
<p>
  Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen
  erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag
  zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns
  eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei
  der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde
  ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser
  Rückzahlung Entgelte berechnet.
</p>
<h3>Vorzeitiges Erlöschen des Widerrufsrechts</h3>
<p>
  Der Komplett-Report ist ein digitaler Inhalt, der nicht auf einem körperlichen
  Datenträger geliefert wird. Ihr Widerrufsrecht erlischt vorzeitig, wenn wir mit der
  Ausführung des Vertrags begonnen haben, nachdem Sie ausdrücklich zugestimmt haben, dass
  wir vor Ablauf der Widerrufsfrist mit der Ausführung beginnen, und Sie gesondert
  bestätigt haben, dass Sie durch diese Zustimmung mit Beginn der Ausführung Ihr
  Widerrufsrecht verlieren (§ 356 Abs. 6 BGB). Beide Erklärungen holen wir über eine
  Pflicht-Checkbox auf unserer eigenen Bezahlseite ein, bevor Sie zur Zahlung bei Stripe
  weitergeleitet werden; der Komplett-Report wird unmittelbar nach der Zahlungsbestätigung
  freigeschaltet.
</p>
<h3>Muster-Widerrufsformular</h3>
<p>
  Wenn Sie den Vertrag widerrufen wollen, füllen Sie bitte dieses Formular aus und senden
  Sie es zurück.
</p>
<blockquote>
  <p>
    An Enver Cetin, Lärchenstraße 20C, 84435 Lengdorf,
    kontakt@nebenkosten-ninja.de:
  </p>
  <p>
    Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den
    Kauf der folgenden Waren (*) / die Erbringung der folgenden Dienstleistung (*)
  </p>
  <p>
    Bestellt am (*) / erhalten am (*)<br />
    Name des/der Verbraucher(s)<br />
    Anschrift des/der Verbraucher(s)<br />
    Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)<br />
    Datum
  </p>
  <p>(*) Unzutreffendes streichen.</p>
</blockquote>
`.trim();

export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    slug: 'impressum',
    title: 'Impressum',
    metaDescription:
      'Impressum von Nebenkosten-Ninja: Anbieterkennzeichnung nach § 5 DDG, Kontakt und Umsatzsteuerangabe.',
    bodyHtml: IMPRESSUM,
  },
  {
    slug: 'datenschutz',
    title: 'Datenschutzerklärung',
    metaDescription:
      'Datenschutzerklärung von Nebenkosten-Ninja: Welche Daten verarbeitet werden, wo die Prüfung stattfindet und welche Rechte Sie haben.',
    bodyHtml: DATENSCHUTZ,
  },
  {
    slug: 'agb',
    title: 'Allgemeine Geschäftsbedingungen',
    metaDescription:
      'AGB von Nebenkosten-Ninja: Leistungsbeschreibung des Schnell-Checks und des Komplett-Reports, Preise, Widerrufsrecht und Haftung.',
    bodyHtml: AGB,
  },
  {
    slug: 'widerruf',
    title: 'Widerrufsbelehrung',
    metaDescription:
      'Widerrufsbelehrung und Muster-Widerrufsformular für den Komplett-Report von Nebenkosten-Ninja.',
    bodyHtml: WIDERRUF,
  },
];

export function legalDocument(slug: LegalSlug): LegalDocument {
  const doc = LEGAL_DOCUMENTS.find((d) => d.slug === slug);
  if (!doc) throw new Error(`Unbekanntes Rechtsdokument: ${slug}`);
  return doc;
}
