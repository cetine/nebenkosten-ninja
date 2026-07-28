# Fristen-Kalender — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Der Prüfbericht bietet einen Kalender-Download, der die Einwendungsfrist nach §556 Abs. 3 S. 5–6 BGB als zwei Tagestermine in den Kalender der Nutzerin legt — vier Wochen vorher als Handlungsaufforderung und am Fristende selbst.

**Architecture:** Das Fristdatum existiert heute nur als formatierter deutscher String in einem `useMemo` in `App.tsx:389-396`. Es bekommt zuerst ein Zuhause: eine reine Funktion in `src/engine/dates.ts`, die `{ date, label }` liefert. Darauf setzt ein eigenständiger ICS-Generator in `src/calendar/` auf, der ausschließlich mit einem `Date` und Zahlen arbeitet — keine DOM-, keine React-Abhängigkeit, damit er vollständig testbar bleibt. Die Ergebnisansicht bekommt einen Download-Knopf; ohne Zugangsdatum erscheint statt des Knopfes ein Hinweis, der zurück ins Formular führt.

**Tech Stack:** TypeScript, React 19, Vitest.

## Global Constraints

- Kein Production-Deploy in diesem Plan. Verifikation über `npm test`, `npm run build`, `npm run dev`.
- Keine neue Abhängigkeit. Der ICS-Text wird von Hand erzeugt; `ics`-Pakete lösen ein Problem, das hier aus 40 Zeilen besteht, und ziehen Bundle-Gewicht in eine reine Client-App.
- Der Kalender-Download ist **kostenlos** — er erscheint für freie und freigeschaltete Nutzer gleichermaßen, wie das Fristen-Banner heute (`ResultsDashboard.tsx:116-120`).
- Keine Zeitzonenabhängigkeit: Termine sind reine Tagestermine (`DTSTART;VALUE=DATE:YYYYMMDD`). Ein `toISOString()` auf ein Local-Time-`Date` verschiebt den Tag westlich von UTC und ist verboten.
- Bindende Terminologie: Einwendungsfrist, Widerspruchsbrief, Prüfbericht, Belegeinsicht.
- Die Erinnerung liegt **nicht** auf dem letzten Tag: `de.results.einwendungsfrist` sagt, dass Einwendungen danach ausgeschlossen sind — eine Erinnerung am Stichtag wäre schlechter Rat.

---

## File Structure

| Datei | Verantwortung |
|---|---|
| `src/engine/dates.ts` (ändern) | `addMonths` überlaufsicher; neue Funktion `einwendungsfrist()` als einzige Quelle des Fristdatums. |
| `src/engine/__tests__/dates.test.ts` (neu) | Monatsüberlauf, Schaltjahr, Fristberechnung, ungültige Eingaben. |
| `src/calendar/buildIcs.ts` (neu) | Reine Funktion `buildEinwendungsfristIcs()` — String rein, iCalendar-String raus. |
| `src/calendar/__tests__/buildIcs.test.ts` (neu) | Struktur, Zeilenfaltung, CRLF, Tagestermine, Escaping. |
| `src/calendar/downloadIcs.ts` (neu) | Browser-Seite: Blob, Object-URL, Anker. Gehärtete Fassung des Musters aus `LetterView.tsx:22-30`. |
| `src/components/ResultsDashboard.tsx` (ändern) | Prop `einwendungsfristEnd?: string` → `einwendungsfrist?: Einwendungsfrist`; Download-Knopf plus Leerzustand. |
| `src/App.tsx` (ändern) | Nutzt `einwendungsfrist()`; reicht das Objekt durch; neuer Callback `onEditInput`; `receivedDate` aus der Extraktion befüllen. |
| `src/i18n/de.ts` (ändern) | Neue Strings für Knopf, Terminnamen und Leerzustand; `form.receivedDate` verliert „(optional)". |

---

### Task 1: `addMonths` überlaufsicher machen

**Files:**
- Modify: `src/engine/dates.ts:11-15`
- Create: `src/engine/__tests__/dates.test.ts`

**Interfaces:**
- Consumes: nichts.
- Produces: `addMonths(date: Date, months: number): Date` — unveränderte Signatur, korrigiertes Verhalten.

**Hintergrund:** `setMonth` rollt über: 29.02.2024 plus 12 Monate ergibt heute den 01.03.2025 statt den 28.02.2025. Bei einer Ausschlussfrist ist ein still um einen Tag falscher Kalendereintrag schlimmer als gar keiner. Die Funktion wird von `deadlineCheck.ts:17` und `App.tsx:394` genutzt — beide Aufrufer profitieren.

- [ ] **Step 1: Write the failing test**

`src/engine/__tests__/dates.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { addMonths, parseDate } from '../dates';

const d = (iso: string) => {
  const [y, m, day] = iso.split('-').map(Number);
  return new Date(y, m - 1, day);
};

describe('addMonths', () => {
  it('addiert im Normalfall glatt', () => {
    expect(addMonths(d('2025-01-15'), 12)).toEqual(d('2026-01-15'));
  });

  it('klemmt den 29. Februar auf den 28., statt in den März zu rollen', () => {
    expect(addMonths(d('2024-02-29'), 12)).toEqual(d('2025-02-28'));
  });

  it('klemmt den 31. auf das Monatsende des Zielmonats', () => {
    expect(addMonths(d('2025-01-31'), 1)).toEqual(d('2025-02-28'));
    expect(addMonths(d('2025-03-31'), 1)).toEqual(d('2025-04-30'));
  });

  it('behält den 29. Februar, wenn das Zieljahr ein Schaltjahr ist', () => {
    expect(addMonths(d('2024-02-29'), 48)).toEqual(d('2028-02-29'));
  });

  it('verändert das übergebene Datum nicht', () => {
    const original = d('2025-01-31');
    addMonths(original, 1);
    expect(original).toEqual(d('2025-01-31'));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/engine/__tests__/dates.test.ts`
Expected: FAIL — der 29.02.-Test meldet `2025-03-01` statt `2025-02-28`.

- [ ] **Step 3: Implementierung korrigieren**

In `src/engine/dates.ts`:

```ts
/**
 * Addiert Monate und klemmt dabei auf das Monatsende des Zielmonats, statt
 * überzurollen: 29.02. + 12 Monate ergibt den 28.02., nicht den 01.03.
 * Bei einer Ausschlussfrist wäre ein still verschobener Tag ein echter Fehler.
 */
export function addMonths(date: Date, months: number): Date {
  const day = date.getDate();
  const result = new Date(date.getTime());
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDayOfTargetMonth = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDayOfTargetMonth));
  return result;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/engine/__tests__/dates.test.ts && npx vitest run src/engine/__tests__/deadlineCheck.test.ts`
Expected: Beide PASS — die bestehende `deadlineCheck`-Suite darf nicht brechen.

- [ ] **Step 5: Commit**

```bash
git add src/engine/dates.ts src/engine/__tests__/dates.test.ts
git commit -m "fix(dates): addMonths klemmt auf monatsende statt überzurollen"
```

---

### Task 2: Die Einwendungsfrist bekommt ein Zuhause

**Files:**
- Modify: `src/engine/dates.ts`
- Modify: `src/engine/__tests__/dates.test.ts`

**Interfaces:**
- Consumes: `parseDate`, `addMonths`.
- Produces:
  ```ts
  export type Einwendungsfrist = { date: Date; label: string };
  export function einwendungsfrist(receivedDate: string | undefined): Einwendungsfrist | null;
  ```
  `receivedDate` im Format `DD.MM.YYYY` (so liegt es in `UserInput.receivedDate`, `src/engine/types.ts:28-29`). `label` ist die deutsche Datumsanzeige `TT.MM.JJJJ`.

**Hintergrund:** Heute rechnet `App.tsx:389-396` das Datum aus und wirft das `Date`-Objekt sofort weg — nur der formatierte String überlebt. Der Kalender braucht das Datum. Zurückparsen des deutschen Strings wäre der falsche Weg.

- [ ] **Step 1: Write the failing test**

Ergänze in `src/engine/__tests__/dates.test.ts`:

```ts
import { einwendungsfrist } from '../dates';

describe('einwendungsfrist', () => {
  it('endet zwölf Monate nach Zugang', () => {
    const frist = einwendungsfrist('15.01.2026');
    expect(frist?.date).toEqual(d('2027-01-15'));
    expect(frist?.label).toBe('15.01.2027');
  });

  it('erbt die Monatsende-Klemmung', () => {
    expect(einwendungsfrist('29.02.2024')?.label).toBe('28.02.2025');
  });

  it('liefert null ohne Zugangsdatum', () => {
    expect(einwendungsfrist(undefined)).toBeNull();
    expect(einwendungsfrist('')).toBeNull();
  });

  it('liefert null bei unlesbarem Datum', () => {
    expect(einwendungsfrist('31.02.2026')).toBeNull();
    expect(einwendungsfrist('2026-01-15')).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/engine/__tests__/dates.test.ts -t einwendungsfrist`
Expected: FAIL — `einwendungsfrist is not a function`.

- [ ] **Step 3: Funktion schreiben**

In `src/engine/dates.ts` ergänzen:

```ts
/** Ende der 12-Monats-Einwendungsfrist des Mieters (§556 Abs. 3 S. 5–6 BGB). */
export type Einwendungsfrist = { date: Date; label: string };

/**
 * Einzige Quelle des Fristdatums. Liefert Datum UND Anzeigeform, damit
 * Konsumenten den deutschen String nie zurückparsen müssen.
 * @param receivedDate Zugang der Abrechnung im Format TT.MM.JJJJ
 */
export function einwendungsfrist(receivedDate: string | undefined): Einwendungsfrist | null {
  if (!receivedDate) return null;
  const received = parseDate(receivedDate);
  if (!received) return null;
  const date = addMonths(received, 12);
  return {
    date,
    label: date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }),
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/engine/__tests__/dates.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/dates.ts src/engine/__tests__/dates.test.ts
git commit -m "feat(dates): einwendungsfrist als geteilte funktion mit datum und label"
```

---

### Task 3: ICS-Generator

**Files:**
- Create: `src/calendar/buildIcs.ts`
- Create: `src/calendar/__tests__/buildIcs.test.ts`

**Interfaces:**
- Consumes: nichts (reine Funktion, nimmt `Date` entgegen).
- Produces:
  ```ts
  export type IcsInput = {
    deadline: Date;
    /** Strittige Gesamtsumme in Euro, für den Termintext */
    disputedTotalEur?: number;
    /** Zeitstempel für DTSTAMP — als Parameter, damit Tests deterministisch sind */
    now: Date;
  };
  export function buildEinwendungsfristIcs(input: IcsInput): string;
  export const REMINDER_DAYS_BEFORE = 28;
  ```

**Hintergrund:** `.ics` verzeiht wenig. Ohne CRLF, `PRODID`, `UID`, `DTSTAMP` und 75-Oktett-Faltung lehnen Apple Kalender und Outlook die Datei stillschweigend ab — die Nutzerin sieht nur, dass „nichts passiert". Deshalb ist der Generator eine reine Funktion mit eigener Testsuite.

- [ ] **Step 1: Write the failing test**

`src/calendar/__tests__/buildIcs.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildEinwendungsfristIcs, REMINDER_DAYS_BEFORE } from '../buildIcs';

const NOW = new Date(2026, 6, 28, 10, 30, 0);
const DEADLINE = new Date(2027, 0, 15);

const ics = () => buildEinwendungsfristIcs({ deadline: DEADLINE, disputedTotalEur: 248.5, now: NOW });

describe('buildEinwendungsfristIcs', () => {
  it('rahmt einen gültigen Kalender', () => {
    const out = ics();
    expect(out.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(out.endsWith('END:VCALENDAR\r\n')).toBe(true);
    expect(out).toContain('VERSION:2.0');
    expect(out).toContain('PRODID:-//Nebenkosten-Ninja//Einwendungsfrist//DE');
    expect(out).toContain('CALSCALE:GREGORIAN');
  });

  it('nutzt durchgehend CRLF', () => {
    expect(ics().split('\n').every((line, i, all) => i === all.length - 1 || line.endsWith('\r'))).toBe(true);
  });

  it('erzeugt zwei Termine', () => {
    const out = ics();
    expect(out.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(out.match(/END:VEVENT/g)).toHaveLength(2);
  });

  it('legt die Erinnerung vier Wochen vor die Frist', () => {
    expect(REMINDER_DAYS_BEFORE).toBe(28);
    expect(ics()).toContain('DTSTART;VALUE=DATE:20261218');
  });

  it('legt den zweiten Termin auf das Fristende', () => {
    expect(ics()).toContain('DTSTART;VALUE=DATE:20270115');
  });

  it('nutzt reine Tagestermine mit exklusivem Ende, nie UTC-Zeitstempel', () => {
    const out = ics();
    expect(out).toContain('DTEND;VALUE=DATE:20270116');
    expect(out).not.toMatch(/DTSTART:\d{8}T\d{6}Z/);
  });

  it('setzt stabile, eindeutige UIDs', () => {
    const uids = [...ics().matchAll(/^UID:(.+)\r$/gm)].map((m) => m[1]);
    expect(uids).toHaveLength(2);
    expect(new Set(uids).size).toBe(2);
    expect(uids.every((u) => u.endsWith('@nebenkosten-ninja.de'))).toBe(true);
    expect(buildEinwendungsfristIcs({ deadline: DEADLINE, now: new Date(2026, 8, 1) })).toContain(uids[0]);
  });

  it('setzt DTSTAMP aus dem übergebenen Zeitpunkt', () => {
    expect(ics()).toContain('DTSTAMP:20260728T103000Z');
  });

  it('nennt die strittige Summe im Termintext', () => {
    expect(ics()).toContain('248,50');
  });

  it('lässt die Summe weg, wenn keine übergeben wurde', () => {
    const out = buildEinwendungsfristIcs({ deadline: DEADLINE, now: NOW });
    expect(out).not.toContain('undefined');
    expect(out).not.toContain('NaN');
  });

  it('maskiert Sonderzeichen nach RFC 5545', () => {
    const out = ics();
    const description = out.match(/^DESCRIPTION:(.+(?:\r\n .+)*)\r$/m)?.[1] ?? '';
    expect(description).not.toMatch(/(?<!\\)[,;]/);
    expect(description).not.toContain('\n');
  });

  it('faltet Zeilen auf höchstens 75 Oktett', () => {
    for (const line of ics().split('\r\n')) {
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
    }
  });

  it('setzt für jeden Termin eine Erinnerung am Morgen', () => {
    expect(ics().match(/BEGIN:VALARM/g)).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/calendar/__tests__/buildIcs.test.ts`
Expected: FAIL — `Failed to resolve import "../buildIcs"`.

- [ ] **Step 3: Generator schreiben**

`src/calendar/buildIcs.ts`:

```ts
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
 */

export type IcsInput = {
  deadline: Date;
  disputedTotalEur?: number;
  /** Zeitstempel für DTSTAMP; als Parameter, damit Tests deterministisch bleiben. */
  now: Date;
};

/** Puffer für Belegeinsicht und Postlauf — die Erinnerung liegt nicht auf dem Stichtag. */
export const REMINDER_DAYS_BEFORE = 28;

const PRODID = '-//Nebenkosten-Ninja//Einwendungsfrist//DE';
const UID_DOMAIN = 'nebenkosten-ninja.de';

const pad = (n: number) => String(n).padStart(2, '0');

/** YYYYMMDD in lokaler Zeit — niemals über toISOString(). */
function dateStamp(date: Date): string {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

/** UTC-Zeitstempel für DTSTAMP (dort ist Z korrekt und gefordert). */
function utcStamp(date: Date): string {
  return (
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}Z`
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

/** RFC 5545 §3.1: Zeilen auf 75 Oktett falten, Folgezeilen mit einem Leerzeichen. */
function foldLine(line: string): string {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) return line;

  const parts: string[] = [];
  let start = 0;
  let limit = 75;
  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length);
    // Nicht mitten in eine UTF-8-Sequenz schneiden.
    while (end > start && end < bytes.length && (bytes[end] & 0xc0) === 0x80) end -= 1;
    parts.push(bytes.subarray(start, end).toString('utf8'));
    start = end;
    limit = 74; // Folgezeilen tragen ein führendes Leerzeichen.
  }
  return parts.join('\r\n ');
}

const eur = (value: number) => `${value.toFixed(2).replace('.', ',')} EUR`;

type EventInput = {
  uid: string;
  start: Date;
  summary: string;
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
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    'TRANSP:TRANSPARENT',
    'BEGIN:VALARM',
    'TRIGGER:PT9H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(summary)}`,
    'END:VALARM',
    'END:VEVENT',
  ];
}

export function buildEinwendungsfristIcs({ deadline, disputedTotalEur, now }: IcsInput): string {
  const stamp = utcStamp(now);
  const reminderDate = addDays(deadline, -REMINDER_DAYS_BEFORE);
  const key = dateStamp(deadline);
  const amount =
    typeof disputedTotalEur === 'number' && Number.isFinite(disputedTotalEur) && disputedTotalEur > 0
      ? ` Strittig laut Prüfbericht: ${eur(disputedTotalEur)}.`
      : '';

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${PRODID}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...renderEvent({
      uid: `nn-widerspruch-${key}@${UID_DOMAIN}`,
      start: reminderDate,
      summary: 'Widerspruch gegen die Nebenkostenabrechnung abschicken',
      description:
        `In vier Wochen endet die Einwendungsfrist nach §556 Abs. 3 BGB.${amount}` +
        ' Widerspruchsbrief abschicken und bei Bedarf Belegeinsicht verlangen.',
      stamp,
    }),
    ...renderEvent({
      uid: `nn-einwendungsfrist-${key}@${UID_DOMAIN}`,
      start: deadline,
      summary: 'Letzter Tag der Einwendungsfrist',
      description:
        'Heute endet die 12-Monats-Einwendungsfrist nach §556 Abs. 3 S. 5-6 BGB.' +
        ' Danach sind Einwendungen gegen diese Abrechnung ausgeschlossen.',
      stamp,
    }),
    'END:VCALENDAR',
  ];

  return `${lines.map(foldLine).join('\r\n')}\r\n`;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/calendar/__tests__/buildIcs.test.ts`
Expected: PASS (alle 13 Tests).

- [ ] **Step 5: Commit**

```bash
git add src/calendar/buildIcs.ts src/calendar/__tests__/buildIcs.test.ts
git commit -m "feat(calendar): ics-generator für die einwendungsfrist"
```

---

### Task 4: Download-Helfer

**Files:**
- Create: `src/calendar/downloadIcs.ts`

**Interfaces:**
- Consumes: nichts.
- Produces: `export function downloadIcs(content: string, filename: string): void`

**Hintergrund:** `LetterView.tsx:22-30` hängt den Anker nie ans DOM und ruft `revokeObjectURL` sofort nach `click()` auf. Das funktioniert in Chrome, ist aber in Firefox und Safari unzuverlässig — der Download bricht ab, bevor die URL gelesen wurde. Die neue Fassung härtet beides.

- [ ] **Step 1: Helfer schreiben**

`src/calendar/downloadIcs.ts`:

```ts
/**
 * Startet den Download einer iCalendar-Datei.
 *
 * Gegenüber dem älteren Muster in LetterView gehärtet: Der Anker wird ans DOM
 * gehängt (Firefox ignoriert click() auf losgelösten Elementen) und die
 * Object-URL erst im nächsten Tick freigegeben (Safari bricht den Download
 * sonst ab).
 */
export function downloadIcs(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
```

- [ ] **Step 2: Typprüfung**

Run: `npm run build`
Expected: Grün.

- [ ] **Step 3: Commit**

```bash
git add src/calendar/downloadIcs.ts
git commit -m "feat(calendar): gehärteter download-helfer für .ics-dateien"
```

---

### Task 5: Texte

**Files:**
- Modify: `src/i18n/de.ts:17` und `:60-75`

**Interfaces:**
- Consumes: nichts.
- Produces: die Schlüssel `results.calendarButton`, `results.calendarHint`, `results.calendarMissingDate`, `results.calendarMissingDateAction`.

- [ ] **Step 1: Strings ergänzen**

In `src/i18n/de.ts` im `form`-Block Zeile 17 ersetzen:

```ts
    receivedDate: 'Abrechnung erhalten am',
    receivedDateHint: 'Damit berechnen wir deine Einwendungsfrist nach §556 BGB — und du bekommst sie als Kalendereintrag.',
```

Im `results`-Block ergänzen (und den ungenutzten Schlüssel `exportPdf` in Zeile 71 entfernen — er wird nirgends referenziert):

```ts
    calendarButton: 'Frist in Kalender eintragen',
    calendarHint: 'Zwei Termine: vier Wochen vorher als Erinnerung und der letzte Tag der Frist.',
    calendarMissingDate: 'Trag das Zugangsdatum deiner Abrechnung nach, dann berechnen wir deine Einwendungsfrist und du bekommst sie als Kalendereintrag.',
    calendarMissingDateAction: 'Zugangsdatum nachtragen',
```

- [ ] **Step 2: Auf tote Referenz prüfen**

Run: `grep -rn "exportPdf" src/`
Expected: Keine Treffer mehr.

- [ ] **Step 3: Commit**

```bash
git add src/i18n/de.ts
git commit -m "feat(i18n): texte für den fristen-kalender, ungenutzten schlüssel entfernt"
```

---

### Task 6: Download-Knopf und Leerzustand in der Ergebnisansicht

**Files:**
- Modify: `src/components/ResultsDashboard.tsx:17`, `:86`, `:116-120`
- Modify: `src/App.tsx:389-396`, `:455-470`

**Interfaces:**
- Consumes: `einwendungsfrist()` aus Task 2, `buildEinwendungsfristIcs()` aus Task 3, `downloadIcs()` aus Task 4.
- Produces: `ResultsDashboard`-Props ändern sich:
  - entfällt: `einwendungsfristEnd?: string`
  - neu: `einwendungsfrist?: Einwendungsfrist`
  - neu: `onEditInput: () => void` — führt zurück in den Prüfbogen, **ohne** die Eingaben zu verwerfen (im Gegensatz zu `onReset`).

- [ ] **Step 1: App.tsx auf die geteilte Funktion umstellen**

In `src/App.tsx` den Import ergänzen (`parseDate` wird an dieser Stelle nicht mehr gebraucht — prüfen, ob es anderswo in der Datei noch verwendet wird, bevor es aus dem Import fliegt):

```ts
import { einwendungsfrist } from './engine/dates';
```

`useMemo` in Zeile 389-396 ersetzen durch:

```ts
  const frist = useMemo(() => einwendungsfrist(lastInput?.receivedDate), [lastInput]);
```

Und in der Übergabe an `ResultsDashboard` (Zeile ~464):

```tsx
            einwendungsfrist={frist ?? undefined}
            onEditInput={() => setView('form')}
```

- [ ] **Step 2: ResultsDashboard umstellen**

Import ergänzen:

```ts
import type { Einwendungsfrist } from '../engine/dates';
import { buildEinwendungsfristIcs } from '../calendar/buildIcs';
import { downloadIcs } from '../calendar/downloadIcs';
import { CalendarPlus } from 'lucide-react';
```

Prop-Typ (Zeile 17) ersetzen:

```ts
  /** Ende der 12-Monats-Einwendungsfrist (§556 Abs. 3 S. 5–6 BGB), falls das Zugangsdatum bekannt ist */
  einwendungsfrist?: Einwendungsfrist;
  /** Zurück in den Prüfbogen, ohne die Eingaben zu verwerfen */
  onEditInput: () => void;
```

Destrukturierung in Zeile 86 entsprechend anpassen (`einwendungsfristEnd` → `einwendungsfrist`, `onEditInput` ergänzen).

Den Banner-Block (Zeile 116-120) ersetzen:

```tsx
      {einwendungsfrist ? (
        <div className="mb-4 max-w-2xl">
          <p className="text-sm text-ink-soft font-body">
            {de.results.einwendungsfrist.replace('{date}', einwendungsfrist.label)}
          </p>
          <button
            type="button"
            onClick={() => {
              track('ics_downloaded');
              downloadIcs(
                buildEinwendungsfristIcs({
                  deadline: einwendungsfrist.date,
                  disputedTotalEur: summary.totalSavingPotentialEur,
                  now: new Date(),
                }),
                'einwendungsfrist-nebenkostenabrechnung.ics'
              );
            }}
            className="mt-2 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint hover:text-ink transition-colors duration-150"
          >
            <CalendarPlus size={14} aria-hidden="true" />
            {de.results.calendarButton}
          </button>
          <p className="mt-1 text-xs text-ink-faint font-body">{de.results.calendarHint}</p>
        </div>
      ) : (
        <div className="mb-4 max-w-2xl">
          <p className="text-sm text-ink-soft font-body">{de.results.calendarMissingDate}</p>
          <button
            type="button"
            onClick={onEditInput}
            className="mt-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-faint hover:text-ink transition-colors duration-150 underline decoration-line underline-offset-2"
          >
            {de.results.calendarMissingDateAction}
          </button>
        </div>
      )}
```

- [ ] **Step 3: Ereignisnamen freischalten**

`AnalyticsEvent` in `src/analytics/track.ts:12-21` ist eine geschlossene Union — `track('ics_downloaded')` würde ohne diesen Schritt am Typcheck scheitern. Ergänze:

```ts
  | 'purchase_completed'
  | 'ics_downloaded';
```

Und in `src/components/ResultsDashboard.tsx` den Import ergänzen:

```ts
import { track } from '../analytics/track';
```

- [ ] **Step 4: Build und Tests**

Run: `npm run build && npm test && npm run lint`
Expected: Alles grün. Der Build fängt jeden vergessenen Aufrufer der alten Prop ab, weil `einwendungsfristEnd` ersatzlos entfällt.

- [ ] **Step 5: Manuell durchspielen**

Run: `npm run dev`

1. Prüfung **mit** Zugangsdatum → der Knopf erscheint, der Download liefert eine `.ics`.
2. Datei per Doppelklick in den Systemkalender importieren → zwei Tagestermine, 28 Tage auseinander, korrekte Titel.
3. Prüfung **ohne** Zugangsdatum → statt des Knopfes der Hinweis; Klick auf „Zugangsdatum nachtragen" führt zurück in den ausgefüllten Prüfbogen, ohne Datenverlust.

- [ ] **Step 6: Commit**

```bash
git add src/App.tsx src/components/ResultsDashboard.tsx
git commit -m "feat(results): kalender-download für die einwendungsfrist mit leerzustand"
```

---

### Task 7: Zugangsdatum aus der Extraktion übernehmen

**Files:**
- Modify: `src/App.tsx:303-309`
- Modify: `api/_lib/ai.ts:327-338`
- Create: `api/_lib/__tests__/aiExtractNormalisation.test.ts`

**Interfaces:**
- Consumes: `ExtractedStatement.receivedDate?: string` (`src/pdf/parseStatementText.ts:15`).
- Produces: `handlePdfExtracted` setzt `receivedDate`; `aiExtractPositions` liefert `receivedDate` nur noch, wenn es ein gültiges `TT.MM.JJJJ`-Datum ist.

**Hintergrund:** `handlePdfExtracted` setzt heute Größe, Zeitraum, Nachzahlung und Rohtext — aber nicht das Zugangsdatum, obwohl das KI-Schema (`api/_lib/ai.ts:321`) es kennt. Gleichzeitig reicht `api/_lib/ai.ts:338` (`return { ...result, positions }`) Modellausgaben ungeprüft durch. Beides zusammen wäre gefährlich: Ein halluziniertes Datum würde direkt eine Rechtsfrist erzeugen.

- [ ] **Step 1: Write the failing test**

`api/_lib/__tests__/aiExtractNormalisation.test.ts` — testet die Normalisierungsfunktion, die Schritt 3 aus `aiExtractPositions` herauslöst:

```ts
import { describe, expect, it } from 'vitest';
import { normalizeReceivedDate } from '../ai.js';

describe('normalizeReceivedDate', () => {
  it('übernimmt ein gültiges deutsches Datum', () => {
    expect(normalizeReceivedDate('15.01.2026')).toBe('15.01.2026');
  });

  it('verwirft ein unmögliches Datum', () => {
    expect(normalizeReceivedDate('31.02.2026')).toBeUndefined();
  });

  it('verwirft fremde Formate', () => {
    expect(normalizeReceivedDate('2026-01-15')).toBeUndefined();
    expect(normalizeReceivedDate('15/01/2026')).toBeUndefined();
  });

  it('verwirft alles, was kein String ist', () => {
    expect(normalizeReceivedDate(undefined)).toBeUndefined();
    expect(normalizeReceivedDate(42)).toBeUndefined();
    expect(normalizeReceivedDate({ day: 1 })).toBeUndefined();
  });

  it('verwirft unplausible Jahre', () => {
    expect(normalizeReceivedDate('15.01.1899')).toBeUndefined();
    expect(normalizeReceivedDate('15.01.2999')).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run api/_lib/__tests__/aiExtractNormalisation.test.ts`
Expected: FAIL — `normalizeReceivedDate is not a function`.

- [ ] **Step 3: Normalisierung schreiben und verdrahten**

In `api/_lib/ai.ts` ergänzen:

```ts
/**
 * Modellausgaben sind Fremddaten. Ein Zugangsdatum wird zur Grundlage einer
 * Rechtsfrist — es darf nur durch, wenn es ein echtes TT.MM.JJJJ-Datum ist.
 */
export function normalizeReceivedDate(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
  if (!match) return undefined;
  const [, dd, mm, yyyy] = match;
  const day = Number(dd);
  const month = Number(mm);
  const year = Number(yyyy);
  if (year < 2000 || year > 2100) return undefined;
  const date = new Date(year, month - 1, day);
  if (date.getDate() !== day || date.getMonth() !== month - 1 || date.getFullYear() !== year) {
    return undefined;
  }
  return `${dd}.${mm}.${yyyy}`;
}
```

Und die Rückgabe in Zeile 338 ersetzen:

```ts
  return { ...result, positions, receivedDate: normalizeReceivedDate(result.receivedDate) };
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run api/_lib/__tests__/aiExtractNormalisation.test.ts`
Expected: PASS.

- [ ] **Step 5: Formular befüllen**

In `src/App.tsx` in `handlePdfExtracted` (Zeile 303-309) ergänzen:

```ts
    if (statement.receivedDate) setReceivedDate(isoFromDDMMYYYY(statement.receivedDate));
```

Dieselbe Zeile in `handleAiApply` ergänzen, falls dort ebenfalls Felder übernommen werden.

- [ ] **Step 6: Gesamttest**

Run: `npm test && npm run build`
Expected: Alles grün.

- [ ] **Step 7: Commit**

```bash
git add src/App.tsx api/_lib/ai.ts api/_lib/__tests__/aiExtractNormalisation.test.ts
git commit -m "feat(extract): zugangsdatum validiert übernehmen statt zu verwerfen"
```

---

### Task 8: Gesamtabnahme

**Files:** keine Änderung — reine Verifikation.

- [ ] **Step 1: Volle Testsuite**

Run: `npm test`
Expected: Alle Tests grün, inklusive `dates`, `buildIcs` und `aiExtractNormalisation`.

- [ ] **Step 2: Schaltjahr-Fall im echten Fluss**

Run: `npm run dev`, Prüfung mit Zugangsdatum `29.02.2024` durchführen.
Expected: Das Banner nennt den **28.02.2025**; die heruntergeladene Datei enthält `DTSTART;VALUE=DATE:20250228` und `DTSTART;VALUE=DATE:20250131`.

- [ ] **Step 3: Zeitzonenprüfung**

Run: `TZ=America/Los_Angeles npx vitest run src/calendar src/engine/__tests__/dates.test.ts`
Expected: PASS — kein Termin verschiebt sich um einen Tag.

- [ ] **Step 4: Import in echte Kalender**

Die erzeugte Datei in Apple Kalender **und** Google Kalender importieren.
Expected: Beide akzeptieren sie ohne Fehlermeldung, zeigen zwei Tagestermine mit den richtigen Titeln.

- [ ] **Step 5: Ergebnis festhalten**

Review-Abschnitt in `tasks/todo.md` ergänzen: was gebaut wurde, was verifiziert ist, was offen bleibt.
