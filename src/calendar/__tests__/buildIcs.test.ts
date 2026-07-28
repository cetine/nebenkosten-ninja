import { describe, expect, it } from 'vitest';
import { buildEinwendungsfristIcs, REMINDER_DAYS_BEFORE, foldLine } from '../buildIcs';

const NOW = new Date(2026, 6, 28, 10, 30, 0);
const DEADLINE = new Date(2027, 0, 15);
const REPORT_KEY = 'r1abc';

const ics = () => buildEinwendungsfristIcs({ deadline: DEADLINE, disputedTotalEur: 248.5, now: NOW, reportKey: REPORT_KEY });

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
    // Stabil: gleiche Abrechnung (gleicher reportKey), anderes "now" -> gleiche UID.
    expect(buildEinwendungsfristIcs({ deadline: DEADLINE, now: new Date(2026, 8, 1), reportKey: REPORT_KEY })).toContain(uids[0]);
  });

  describe('UID-Kollision zweier Abrechnungen mit gleichem Zugangsdatum (BEFUND 6)', () => {
    it('erzeugt unterschiedliche UIDs für zwei verschiedene Abrechnungen mit derselben Frist', () => {
      const uidsA = [...buildEinwendungsfristIcs({ deadline: DEADLINE, now: NOW, reportKey: 'reportA' }).matchAll(/^UID:(.+)\r$/gm)].map((m) => m[1]);
      const uidsB = [...buildEinwendungsfristIcs({ deadline: DEADLINE, now: NOW, reportKey: 'reportB' }).matchAll(/^UID:(.+)\r$/gm)].map((m) => m[1]);
      expect(uidsA[0]).not.toBe(uidsB[0]);
      expect(uidsA[1]).not.toBe(uidsB[1]);
    });

    it('erzeugt dieselben UIDs für dieselbe Abrechnung, unabhängig vom Betrag', () => {
      const withAmount = [...buildEinwendungsfristIcs({ deadline: DEADLINE, now: NOW, reportKey: REPORT_KEY, disputedTotalEur: 100 }).matchAll(/^UID:(.+)\r$/gm)].map((m) => m[1]);
      const withoutAmount = [...buildEinwendungsfristIcs({ deadline: DEADLINE, now: NOW, reportKey: REPORT_KEY }).matchAll(/^UID:(.+)\r$/gm)].map((m) => m[1]);
      expect(withAmount).toEqual(withoutAmount);
    });
  });

  it('setzt DTSTAMP als echtes UTC aus dem übergebenen Zeitpunkt', () => {
    // Erwartung unabhängig von der Implementierung hergeleitet (toISOString
    // ist per Definition UTC), nicht als hartcodierter String — sonst prüft
    // der Test nur Selbstkonsistenz, nicht Korrektheit.
    const expectedStamp = NOW.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    expect(ics()).toContain(`DTSTAMP:${expectedStamp}`);
  });

  it('nennt die strittige Summe maskiert im Termintext', () => {
    // RFC 5545 verlangt maskierte Kommas in JEDER TEXT-Property, auch in
    // SUMMARY — "248,50" darf im Rohtext also nicht unmaskiert auftauchen.
    expect(ics()).toContain('248\\,50');
    expect(ics()).not.toContain('248,50');
  });

  it('lässt die Summe weg, wenn keine übergeben wurde', () => {
    const out = buildEinwendungsfristIcs({ deadline: DEADLINE, now: NOW, reportKey: REPORT_KEY });
    expect(out).not.toContain('undefined');
    expect(out).not.toContain('NaN');
  });

  it('maskiert Sonderzeichen nach RFC 5545 in jeder SUMMARY/DESCRIPTION', () => {
    const out = ics();
    // RFC 5545 §3.1: Eine CRLF gefolgt von genau einem Leerzeichen/Tab ist
    // reine Zeilenfaltung, kein Teil des Werts — vor der Prüfung entfalten,
    // sonst reißt eine gefaltete Property den Test auseinander.
    const unfolded = out.replace(/\r\n[ \t]/g, '');
    const values = [...unfolded.matchAll(/^(?:SUMMARY|DESCRIPTION):(.*)\r$/gm)].map((m) => m[1]);
    // 2 Termine × (SUMMARY + VEVENT-DESCRIPTION + VALARM-DESCRIPTION) = 6.
    expect(values).toHaveLength(6);
    for (const value of values) {
      expect(value).not.toMatch(/(?<!\\)[,;]/);
      expect(value).not.toContain('\n');
    }
  });

  it('faltet Zeilen auf höchstens 75 Oktett', () => {
    const encoder = new TextEncoder();
    for (const line of ics().split('\r\n')) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('setzt für jeden Termin eine Erinnerung am Morgen', () => {
    expect(ics().match(/BEGIN:VALARM/g)).toHaveLength(2);
  });

  describe('Rückweg zum Produkt (BEFUND 4)', () => {
    it('setzt eine URL-Property auf jeden Termin', () => {
      const out = ics();
      expect(out.match(/^URL:https:\/\/nebenkosten-ninja\.de\/\r$/gm)).toHaveLength(2);
    });

    it('nennt in der Beschreibung des Erinnerungstermins Belegeinsicht und den strittigen Betrag', () => {
      const unfolded = ics().replace(/\r\n[ \t]/g, '');
      const reminderDescription = unfolded.match(/^DESCRIPTION:(.*)\r$/m)?.[1] ?? '';
      expect(reminderDescription).toContain('Belegeinsicht');
      expect(reminderDescription).toContain('248\\,50');
    });

    it('nennt in beiden Beschreibungen den Weg zurück zum Produkt', () => {
      const unfolded = ics().replace(/\r\n[ \t]/g, '');
      const descriptions = [...unfolded.matchAll(/^DESCRIPTION:(.*)\r$/gm)].map((m) => m[1]);
      // Nur die VEVENT-DESCRIPTION zählt hier (nicht die VALARM-DESCRIPTION,
      // die den Titel wiederholt) — beide Vorkommen matchen aber trotzdem,
      // weil die VALARM-DESCRIPTION der Titel ist und den Link nicht braucht.
      const veventDescriptions = descriptions.filter((d) => d.length > 60);
      expect(veventDescriptions).toHaveLength(2);
      for (const d of veventDescriptions) {
        expect(d).toContain('nebenkosten-ninja.de');
      }
    });
  });

  describe('Vorbehalt aus §556 Abs. 3 S. 6 BGB (BEFUND 8)', () => {
    it('erklärt die Nutzerin nach Fristablauf nicht fälschlich für rechtlos', () => {
      const unfolded = ics().replace(/\r\n[ \t]/g, '');
      const descriptions = [...unfolded.matchAll(/^DESCRIPTION:(.*)\r$/gm)].map((m) => m[1]);
      const deadlineDescription = descriptions.find((d) => d.includes('Heute endet'));
      expect(deadlineDescription).toBeDefined();
      expect(deadlineDescription).toContain('Ausnahme');
      expect(deadlineDescription).toContain('556 Abs. 3 S. 6 BGB');
    });
  });

  describe('foldLine (BEFUND 10: kein Trailing-Whitespace an Faltgrenzen)', () => {
    it('endet nie auf einem Leerzeichen, selbst wenn der 75-Oktett-Schnitt genau darauf fiele', () => {
      // Konstruiert absichtlich so, dass der naive Byte-Schnitt bei Oktett 75
      // exakt auf das Leerzeichen zwischen den beiden Wörtern fällt: "X:" (2) +
      // 72 × "a" füllen die Bytes 0..73, das Leerzeichen liegt auf Byte 74 —
      // exakt der letzte Index, den ein 75-Oktett-Schnitt (Bytes 0..74) noch
      // mitnehmen würde.
      const line = 'X:' + 'a'.repeat(72) + ' ' + 'b'.repeat(20);
      const folded = foldLine(line);
      const physicalLines = folded.split('\r\n');
      expect(physicalLines.length).toBeGreaterThan(1);
      for (const l of physicalLines) {
        expect(l.endsWith(' ')).toBe(false);
      }
    });

    it('bleibt nach Standard-Entfaltung (CRLF + genau ein WSP entfernen) inhaltsgleich zum Original', () => {
      const line = 'X:' + 'a'.repeat(72) + ' ' + 'b'.repeat(20);
      const folded = foldLine(line);
      const unfolded = folded.replace(/\r\n[ \t]/g, '');
      expect(unfolded).toBe(line);
    });

    it('lässt kurze Zeilen unverändert', () => {
      expect(foldLine('X:kurz')).toBe('X:kurz');
    });
  });
});
