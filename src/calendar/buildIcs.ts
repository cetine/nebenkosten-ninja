/**
 * Erzeugt eine iCalendar-Datei mit den zwei Terminen zur Einwendungsfrist
 * (§556 Abs. 3 S. 5–6 BGB).
 *
 * Bewusst von Hand statt per Bibliothek: Der Bedarf sind zwei Tagestermine,
 * und eine reine Funktion ohne Abhängigkeit lässt sich vollständig testen.
 *
 * Zwei Fallen, die hier gelöst sind:
 * - Reine Tagestermine (VALUE=DATE). Ein toISOString() auf ein Local-Time-Date
 *   verschiebt den Tag westlich von UTC — bei einer Ausschlussfrist inakzeptabel.
 * - Zeilenfaltung auf 75 Oktett und CRLF. Ohne beides lehnen Apple Kalender und
 *   Outlook die Datei stillschweigend ab.
 *
 * Die Oktett-Zählung für die Zeilenfaltung nutzt TextEncoder statt Buffer:
 * das ist Client-Code, der im Browser-Bundle landet, und Vite polyfillt
 * Node-Globals wie Buffer dort nicht.
 */

export type IcsInput = {
  deadline: Date;
  /** Strittige Gesamtsumme in Euro, für den Termintext */
  disputedTotalEur?: number;
  /** Zeitstempel für DTSTAMP; als Parameter, damit Tests deterministisch bleiben. */
  now: Date;
  /**
   * Fingerprint der geprüften Abrechnung (siehe payment/reportKey.ts), Teil
   * der UID. Zwei VERSCHIEDENE Abrechnungen können dasselbe Zugangsdatum
   * haben (z.B. zwei Nachträge im selben Umschlag) — ohne diesen Anteil
   * würden ihre Termine kollidieren und sich beim Import gegenseitig
   * überschreiben (BEFUND 6).
   */
  reportKey: string;
};

/** Puffer für Belegeinsicht und Postlauf — die Erinnerung liegt nicht auf dem Stichtag. */
export const REMINDER_DAYS_BEFORE = 28;

const PRODID = '-//Nebenkosten-Ninja//Einwendungsfrist//DE';
const UID_DOMAIN = 'nebenkosten-ninja.de';
/** Rückweg zum Produkt: Der Termin überlebt den Report (nur im Speicher) und
 *  localStorage — ohne Link hat die Nutzerin am Stichtag nichts in der Hand. */
const PRODUCT_URL = 'https://nebenkosten-ninja.de/';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8');

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYYMMDD in lokaler Zeit — niemals über toISOString(). */
function dateStamp(date: Date): string {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

/**
 * Echter UTC-Zeitstempel für DTSTAMP — die einzige Stelle, an der eine
 * UTC-Umrechnung korrekt UND gefordert ist (RFC 5545 verlangt DTSTAMP
 * immer als UTC mit Z-Suffix). Nutzt bewusst getUTC*-Getter, nicht die
 * lokalen Getter wie dateStamp() für die Tagestermine.
 */
function utcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() + days);
  return result;
}

/** RFC 5545 §3.3.11: Backslash, Semikolon, Komma und Zeilenumbrüche maskieren. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * RFC 5545 §3.1: Zeilen auf 75 Oktett falten, Folgezeilen mit einem Leerzeichen.
 *
 * Exportiert (statt privat), weil BEFUND 10 gezielt einen einzelnen
 * Grenzfall testet: Landet der reine Byte-Schnitt exakt auf einem
 * Leerzeichen, darf die entstehende Zeile NICHT darauf enden. Ein korrekter
 * RFC-5545-Entfalter verliert dadurch nichts (CRLF+ein WSP sind reine
 * Faltungsartefakte), aber jeder Transport, der Trailing-Whitespace pro Zeile
 * trimmt (z.B. ein E-Mail-Gateway), würde sonst genau dieses Leerzeichen
 * verschlucken und zwei Wörter verkleben. Die Verschiebung ins nächste
 * Fragment ist verlustfrei: die Folgezeile bekommt dann zwei Leerzeichen
 * (Faltungs-Marker + das echte Inhalts-Leerzeichen), von denen das Entfalten
 * nur eines entfernt.
 */
export function foldLine(line: string): string {
  const bytes = textEncoder.encode(line);
  if (bytes.length <= 75) return line;

  const parts: string[] = [];
  let start = 0;
  let limit = 75;
  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length);
    // Nicht mitten in eine UTF-8-Sequenz schneiden.
    while (end > start && end < bytes.length && (bytes[end] & 0xc0) === 0x80) end -= 1;
    // Nicht auf einem Leerzeichen enden — ins nächste Fragment schieben.
    if (end < bytes.length && end - 1 > start && bytes[end - 1] === 0x20) end -= 1;
    parts.push(textDecoder.decode(bytes.subarray(start, end)));
    start = end;
    limit = 74; // Folgezeilen tragen ein führendes Leerzeichen.
  }
  return parts.join('\r\n ');
}

const eur = (value: number) => `${value.toFixed(2).replace('.', ',')} EUR`;

/**
 * Hängt die strittige Summe lesbar an einen Titel an und maskiert das
 * Ergebnis als Ganzes.
 *
 * RFC 5545 §3.3.11 schließt "," aus jedem TEXT-Wert aus — auch aus SUMMARY,
 * nicht nur aus DESCRIPTION. Das deutsche Dezimalkomma in eur() (z.B.
 * "248,50 EUR") ist also selbst maskierungspflichtig; escapeText() läuft
 * deshalb über den fertig zusammengesetzten String, nicht nur über den
 * Basistitel.
 */
function summaryWithAmount(baseSummary: string, disputedTotalEur: number | undefined): string {
  if (typeof disputedTotalEur !== 'number' || !Number.isFinite(disputedTotalEur) || disputedTotalEur <= 0) {
    return escapeText(baseSummary);
  }
  return escapeText(`${baseSummary} (${eur(disputedTotalEur)} strittig)`);
}

/**
 * Satzfragment mit der strittigen Summe für die Beschreibung des
 * Erinnerungstermins (BEFUND 4) — unabhängig von summaryWithAmount(), das nur
 * den Titel bestückt. Leer, wenn kein Betrag vorliegt.
 */
function disputedAmountSentence(disputedTotalEur: number | undefined): string {
  if (typeof disputedTotalEur !== 'number' || !Number.isFinite(disputedTotalEur) || disputedTotalEur <= 0) {
    return '';
  }
  return ` Strittig laut Prüfbericht: ${eur(disputedTotalEur)}.`;
}

type EventInput = {
  uid: string;
  start: Date;
  /** Bereits maskierter/aufbereiteter Titel — wird unverändert übernommen. */
  summary: string;
  /** Roher Text, wird intern maskiert. */
  description: string;
  stamp: string;
};

function renderEvent({ uid, start, summary, description, stamp }: EventInput): string[] {
  return [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${dateStamp(start)}`,
    `DTEND;VALUE=DATE:${dateStamp(addDays(start, 1))}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${escapeText(description)}`,
    // Der Termin überlebt den Report (nur im Speicher, ggf. gesperrt) und
    // localStorage — ohne Rückweg hat die Nutzerin am Stichtag nichts in der
    // Hand (BEFUND 4).
    `URL:${PRODUCT_URL}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'TRIGGER:PT9H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${summary}`,
    'END:VALARM',
    'END:VEVENT',
  ];
}

export function buildEinwendungsfristIcs({ deadline, disputedTotalEur, now, reportKey }: IcsInput): string {
  const stamp = utcStamp(now);
  const reminderDate = addDays(deadline, -REMINDER_DAYS_BEFORE);
  // reportKey macht die UID eindeutig, auch wenn zwei verschiedene
  // Abrechnungen dasselbe Zugangsdatum tragen (BEFUND 6).
  const key = `${dateStamp(deadline)}-${reportKey}`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${PRODID}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...renderEvent({
      uid: `nn-widerspruch-${key}@${UID_DOMAIN}`,
      start: reminderDate,
      summary: summaryWithAmount('Widerspruchsbrief abschicken', disputedTotalEur),
      description:
        'In vier Wochen endet die Einwendungsfrist (§556 BGB).' +
        disputedAmountSentence(disputedTotalEur) +
        ' Widerspruchsbrief abschicken und bei Bedarf Belegeinsicht verlangen.' +
        ' Prüfbericht erneut abrufbar unter nebenkosten-ninja.de.',
      stamp,
    }),
    ...renderEvent({
      uid: `nn-einwendungsfrist-${key}@${UID_DOMAIN}`,
      start: deadline,
      summary: escapeText('Letzter Tag der Einwendungsfrist'),
      description:
        'Heute endet die 12-Monats-Einwendungsfrist nach §556 Abs. 3 S. 5-6 BGB.' +
        ' Danach sind Einwendungen gegen diese Abrechnung in der Regel ausgeschlossen' +
        ' (Ausnahme: hast du die Verspätung nicht zu vertreten, bleiben sie es laut' +
        ' §556 Abs. 3 S. 6 BGB weiterhin).' +
        ' Prüfbericht und Belegeinsicht griffbereit halten, falls noch offene Fragen bestehen.' +
        ' Prüfbericht erneut abrufbar unter nebenkosten-ninja.de.',
      stamp,
    }),
    'END:VCALENDAR',
  ];

  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
