import { describe, it, expect } from 'vitest';
import { generateLetter } from '../generateLetter';
import type { CheckResult, UserInput } from '../../engine/types';

const input: UserInput = {
  positions: [{ id: '1', category: 'Heizkosten', amount: 1800 }],
  apartmentSizeSqm: 80,
  persons: 2,
  billingPeriodStart: '01.01.2024',
  billingPeriodEnd: '31.12.2024',
  billingPeriodMonths: 12,
};

const heizungFinding: CheckResult = {
  ruleId: 'per_sqm',
  category: 'Heizkosten',
  status: 'alert',
  message: '„Heizkosten“ liegt 82 % über dem Bundesdurchschnitt.',
  legalRef: 'BetrKV §2 Nr. 4a',
  savingPotentialEur: 811,
};

const okFinding: CheckResult = {
  ruleId: 'per_sqm',
  category: 'Grundsteuer',
  status: 'ok',
  message: 'ok',
};

const deadlineFinding: CheckResult = {
  ruleId: 'deadline',
  category: '_deadline',
  status: 'alert',
  message: 'Die Abrechnung kam ca. 3 Monat(e) zu spät.',
  legalRef: 'BGB §556 Abs. 3 S. 3',
  savingPotentialEur: 420,
};

describe('generateLetter', () => {
  it('contains the billing period, findings and legal anchors', () => {
    const letter = generateLetter(input, [heizungFinding, okFinding]);
    expect(letter).toContain('01.01.2024 – 31.12.2024');
    expect(letter).toContain('Widerspruch');
    expect(letter).toContain('Heizkosten');
    expect(letter).toContain('811');
    expect(letter).toContain('§ 259 BGB');
    expect(letter).toContain('Vorbehalt');
  });

  it('excludes ok findings', () => {
    const letter = generateLetter(input, [heizungFinding, okFinding]);
    expect(letter).not.toContain('Grundsteuer');
  });

  it('adds the deadline paragraph only when the deadline was missed', () => {
    const without = generateLetter(input, [heizungFinding]);
    expect(without).not.toContain('zwölfmonatigen Abrechnungsfrist');

    const withDeadline = generateLetter(input, [heizungFinding, deadlineFinding]);
    expect(withDeadline).toContain('zwölfmonatigen Abrechnungsfrist');
  });

  it('keeps user placeholders for personal data', () => {
    const letter = generateLetter(input, [heizungFinding]);
    expect(letter).toContain('[Ihr Name]');
    expect(letter).toContain('[Name des Vermieters / der Hausverwaltung]');
  });
});
