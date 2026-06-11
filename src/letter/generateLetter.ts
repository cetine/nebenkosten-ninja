import type { CheckResult, UserInput } from '../engine/types';

const eur = (n: number): string => n.toLocaleString('de-DE') + ' €';

function findingBullet(r: CheckResult): string {
  const saving = r.savingPotentialEur !== undefined && r.savingPotentialEur > 0
    ? ` (strittiger Betrag: ca. ${eur(r.savingPotentialEur)})`
    : '';
  const ref = r.legalRef ? ` [${r.legalRef}]` : '';
  return `- ${r.message}${saving}${ref}`;
}

/**
 * Builds a German objection letter (Widerspruch) from the findings.
 * Placeholders in [brackets] are filled in by the user.
 */
export function generateLetter(input: UserInput, results: CheckResult[]): string {
  const findings = results.filter(
    r => r.status !== 'ok' && r.ruleId !== 'missing_category' && r.ruleId !== 'total'
  );
  const deadlineFinding = findings.find(r => r.ruleId === 'deadline');
  const period = `${input.billingPeriodStart} – ${input.billingPeriodEnd}`;

  const lines: string[] = [
    '[Ihr Name]',
    '[Ihre Anschrift]',
    '',
    '[Name des Vermieters / der Hausverwaltung]',
    '[Anschrift des Vermieters]',
    '',
    '[Ort], [Datum]',
    '',
    `Widerspruch gegen die Nebenkostenabrechnung für den Zeitraum ${period}`,
    `Mietobjekt: [Adresse der Wohnung]`,
    '',
    'Sehr geehrte Damen und Herren,',
    '',
    `gegen die oben genannte Nebenkostenabrechnung lege ich hiermit fristgerecht Widerspruch ein (§ 556 Abs. 3 S. 5 BGB). Bei der Prüfung der Abrechnung sind mir folgende Punkte aufgefallen:`,
    '',
    ...findings.map(findingBullet),
    '',
  ];

  if (deadlineFinding) {
    lines.push(
      'Insbesondere weise ich darauf hin, dass mir die Abrechnung erst nach Ablauf der zwölfmonatigen Abrechnungsfrist zugegangen ist. Gemäß § 556 Abs. 3 S. 3 BGB ist die Geltendmachung einer Nachforderung damit ausgeschlossen, sofern Sie die verspätete Geltendmachung zu vertreten haben. Ich behalte mir vor, eine bereits geleistete Nachzahlung zurückzufordern.',
      ''
    );
  }

  lines.push(
    'Zur Überprüfung der Abrechnung bitte ich gemäß § 259 BGB um Einsicht in die der Abrechnung zugrunde liegenden Belege (Rechnungen, Verträge, Leistungsverzeichnisse) bzw. um Übersendung von Kopien. Bitte nennen Sie mir innerhalb von zwei Wochen einen Termin zur Belegeinsicht.',
    '',
    'Eine etwaige Nachzahlung leiste ich bis zur abschließenden Klärung nur unter dem ausdrücklichen Vorbehalt der Rückforderung.',
    '',
    'Ich bitte um schriftliche Stellungnahme bis zum [Datum, z. B. in 3 Wochen].',
    '',
    'Mit freundlichen Grüßen',
    '',
    '[Unterschrift]',
    '[Ihr Name]'
  );

  return lines.join('\n');
}
