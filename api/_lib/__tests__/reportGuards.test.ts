import { describe, it, expect } from 'vitest';
import {
  containsForbiddenClaim, sanitizeExplanations, validateLetter,
  letterAssertsUnsupportedDeadline, letterLeaksRuleId, stripRuleIds,
} from '../reportGuards';

const VALID_LETTER = [
  '[Ihr Name]', '[Ihre Anschrift]', '',
  '[Name des Vermieters / der Hausverwaltung]', '[Anschrift des Vermieters]', '',
  '[Ort], [Datum]', '',
  'Widerspruch gegen die Nebenkostenabrechnung für den Zeitraum 01.01.2024 – 31.12.2024',
  'Mietobjekt: [Adresse der Wohnung]', '',
  'Sehr geehrte Damen und Herren,', '',
  'gegen die oben genannte Nebenkostenabrechnung lege ich fristgerecht Widerspruch ein ' +
    '(§ 556 Abs. 3 S. 5 BGB). Bei der Prüfung sind mir mehrere Punkte aufgefallen, die ich beanstande.',
  'Zur Überprüfung bitte ich um Belegeinsicht nach § 259 BGB innerhalb von zwei Wochen. Eine ' +
    'etwaige Nachzahlung leiste ich nur unter Vorbehalt der Rückforderung. Ich bitte um eine ' +
    'korrigierte Abrechnung innerhalb von vier Wochen.', '',
  'Mit freundlichen Grüßen', '', '[Ihr Name]',
].join('\n');

describe('containsForbiddenClaim', () => {
  it('flags outcome-certainty / prognosis phrasing', () => {
    expect(containsForbiddenClaim('Du bekommst 120 € zurück.')).toBe(true);
    expect(containsForbiddenClaim('Sie haben Anspruch auf Rückzahlung.')).toBe(true);
    expect(containsForbiddenClaim('Der Betrag wird erstattet.')).toBe(true);
    expect(containsForbiddenClaim('Das steht dir zu.')).toBe(true);
  });

  it('does NOT flag legitimate finding language', () => {
    expect(containsForbiddenClaim('Diese Position ist nicht umlagefähig.')).toBe(false);
    expect(containsForbiddenClaim('nur unter Vorbehalt der Rückforderung')).toBe(false);
    expect(containsForbiddenClaim('Das kannst du beanstanden und Belege verlangen.')).toBe(false);
  });
});

describe('sanitizeExplanations', () => {
  it('keeps only explanations whose ruleId matches a finding', () => {
    const out = sanitizeExplanations(
      [{ ruleId: 'perSqm:Gartenpflege', text: 'gut' }, { ruleId: 'erfunden:x', text: 'weg' }],
      ['perSqm:Gartenpflege'],
    );
    expect(out).toEqual([{ ruleId: 'perSqm:Gartenpflege', text: 'gut' }]);
  });

  it('recovers a mangled ruleId via a unique prefix match', () => {
    const out = sanitizeExplanations(
      [{ ruleId: 'deadline', text: 'Frist' }],
      ['deadline:Heizkosten'],
    );
    expect(out).toEqual([{ ruleId: 'deadline:Heizkosten', text: 'Frist' }]);
  });

  it('does not prefix-match when the prefix is ambiguous', () => {
    const out = sanitizeExplanations(
      [{ ruleId: 'perSqm', text: 'welche?' }],
      ['perSqm:Gartenpflege', 'perSqm:Heizkosten'],
    );
    expect(out).toEqual([]);
  });

  it('drops an explanation that makes a forbidden claim', () => {
    const out = sanitizeExplanations(
      [{ ruleId: 'r1', text: 'Du bekommst 50 € zurück.' }],
      ['r1'],
    );
    expect(out).toEqual([]);
  });

  it('dedupes by ruleId, caps text length, and ignores non-strings', () => {
    const long = 'x'.repeat(900);
    const out = sanitizeExplanations(
      [{ ruleId: 'r1', text: long }, { ruleId: 'r1', text: 'zweite' }, { ruleId: 'r1', text: 5 }],
      ['r1'],
    );
    expect(out).toHaveLength(1);
    expect(out[0].text).toHaveLength(600);
  });

  it('returns [] for non-array input', () => {
    expect(sanitizeExplanations(null, ['r1'])).toEqual([]);
    expect(sanitizeExplanations('nope', ['r1'])).toEqual([]);
  });
});

describe('validateLetter', () => {
  it('accepts a well-formed Widerspruch', () => {
    expect(validateLetter(VALID_LETTER)).toBe(true);
  });

  it('rejects a letter missing required anchors', () => {
    expect(validateLetter('Brief')).toBe(false);
    expect(validateLetter(VALID_LETTER.replace('556', '55X'))).toBe(false);
    expect(validateLetter(VALID_LETTER.replace('Mit freundlichen Grüßen', 'Tschüss'))).toBe(false);
  });

  it('rejects a letter that makes a forbidden claim', () => {
    expect(validateLetter(VALID_LETTER + '\nSie bekommen den Betrag zurück.')).toBe(false);
  });

  it('rejects non-strings and out-of-bounds lengths', () => {
    expect(validateLetter(null)).toBe(false);
    expect(validateLetter('kurz')).toBe(false);
    expect(validateLetter('x'.repeat(7000))).toBe(false);
  });
});

describe('letterAssertsUnsupportedDeadline', () => {
  it('flags a late-delivery claim when no deadline finding is present', () => {
    expect(letterAssertsUnsupportedDeadline('Die Abrechnung ging verspätet zu.', false)).toBe(true);
    expect(letterAssertsUnsupportedDeadline('Hinweis gemäß § 556 Abs. 3 S. 3 BGB.', false)).toBe(true);
    expect(letterAssertsUnsupportedDeadline('Hinweis gemäß § 556 Abs. 3 Satz 3 BGB.', false)).toBe(true);
  });

  it('allows late-delivery language when a deadline finding IS present', () => {
    expect(letterAssertsUnsupportedDeadline('Die Abrechnung ging verspätet zu (§ 556 Abs. 3 S. 3 BGB).', true)).toBe(false);
  });

  it('does not flag the standard § 556 Abs. 3 S. 5 objection clause or "Widerspruch"', () => {
    expect(letterAssertsUnsupportedDeadline('Widerspruch gemäß § 556 Abs. 3 S. 5 BGB.', false)).toBe(false);
  });
});

describe('letterLeaksRuleId', () => {
  it('flags an internal ruleId leaked into the letter', () => {
    expect(letterLeaksRuleId('1. Punkt (ruleId: deadline:Abrechnung) – strittig')).toBe(true);
  });

  it('passes a clean letter', () => {
    expect(letterLeaksRuleId('1. Verwaltungskosten sind nicht umlagefähig (§ 1 Abs. 2 BetrKV).')).toBe(false);
  });
});

describe('stripRuleIds', () => {
  it('removes a parenthesised ruleId token and tidies spacing', () => {
    const out = stripRuleIds('1. Verspäteter Zugang (ruleId: deadline:Abrechnung) – strittig: 240 Euro');
    expect(out).toBe('1. Verspäteter Zugang – strittig: 240 Euro');
    expect(letterLeaksRuleId(out)).toBe(false);
  });

  it('removes a bare ruleId token', () => {
    expect(letterLeaksRuleId(stripRuleIds('Punkt 1 ruleId: perSqm:Gartenpflege ist strittig'))).toBe(false);
  });

  it('leaves a clean letter unchanged', () => {
    const clean = 'Verwaltungskosten sind nicht umlagefähig (§ 1 Abs. 2 BetrKV).';
    expect(stripRuleIds(clean)).toBe(clean);
  });
});
