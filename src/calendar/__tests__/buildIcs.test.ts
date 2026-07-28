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
    const encoder = new TextEncoder();
    for (const line of ics().split('\r\n')) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('setzt für jeden Termin eine Erinnerung am Morgen', () => {
    expect(ics().match(/BEGIN:VALARM/g)).toHaveLength(2);
  });
});
