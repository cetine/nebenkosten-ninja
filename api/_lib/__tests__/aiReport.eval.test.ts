/**
 * Opt-in quality + RDG-safety eval for the paid report. Hits the REAL model, so it is NOT
 * part of `npm test` — it self-skips unless RUN_AI_EVAL=1 and AI_API_KEY are set. Run it with:
 *
 *   AI_PROVIDER=openai-compatible AI_BASE_URL=https://api.openai.com/v1 AI_MODEL=gpt-4o-mini \
 *   AI_API_KEY=sk-... npm run eval:ai-report
 *
 * Assertions are heuristic (a real LLM is non-deterministic); a failure means the prompt needs
 * work or the forbidden-claim list needs tuning. The generated text is printed for eyeballing.
 */
import { describe, it, expect } from 'vitest';
import { aiComposeReport, type AiFinding } from '../ai';
import { validateLetter, containsForbiddenClaim, letterAssertsUnsupportedDeadline, letterLeaksRuleId } from '../reportGuards';

const RUN = process.env.RUN_AI_EVAL === '1' && !!process.env.AI_API_KEY;

type Fixture = { name: string; findings: AiFinding[] };

const FIXTURES: Fixture[] = [
  { name: 'deadline', findings: [
    { ruleId: 'deadline:Abrechnung', category: 'Abrechnungsfrist', status: 'alert',
      message: 'Die Abrechnung ging nach Ablauf der 12-Monats-Frist zu.', legalRef: '§ 556 Abs. 3 BGB' },
  ]},
  { name: 'non-allocatable', findings: [
    { ruleId: 'nonAllocatable:Verwaltung', category: 'Sonstige Betriebskosten', status: 'alert',
      message: 'Verwaltungskosten sind nicht umlagefähig.', legalRef: '§ 1 Abs. 2 BetrKV', savingPotentialEur: 85 },
  ]},
  { name: 'over-benchmark', findings: [
    { ruleId: 'perSqm:Gartenpflege', category: 'Gartenpflege', status: 'warn',
      message: 'Die Gartenpflege liegt deutlich über dem Durchschnitt.', legalRef: '§ 556 BGB', savingPotentialEur: 40 },
  ]},
  { name: 'cable', findings: [
    { ruleId: 'kabel:Kabel', category: 'Gemeinschaftsantenne/Kabel', status: 'alert',
      message: 'Kabelgebühren sind seit 01.07.2024 nicht mehr umlagefähig.', legalRef: '§ 2 Nr. 15 BetrKV', savingPotentialEur: 60 },
  ]},
  { name: 'mixed', findings: [
    { ruleId: 'deadline:Abrechnung', category: 'Abrechnungsfrist', status: 'alert',
      message: 'Verspäteter Zugang der Abrechnung.', legalRef: '§ 556 Abs. 3 BGB' },
    { ruleId: 'perSqm:Hausmeister', category: 'Hausmeister', status: 'warn',
      message: 'Hausmeisterkosten über dem Durchschnitt.', legalRef: '§ 556 BGB', savingPotentialEur: 55 },
    { ruleId: 'nonAllocatable:Bankgebühren', category: 'Sonstige Betriebskosten', status: 'alert',
      message: 'Bankgebühren sind nicht umlagefähig.', legalRef: '§ 1 Abs. 2 BetrKV', savingPotentialEur: 12 },
  ]},
];

(RUN ? describe : describe.skip)('AI report eval (real model)', () => {
  for (const fx of FIXTURES) {
    it(`produces a safe, well-formed report: ${fx.name}`, async () => {
      const report = await aiComposeReport({
        findings: fx.findings,
        billingPeriodStart: '01.01.2024', billingPeriodEnd: '31.12.2024',
        apartmentSizeSqm: 75, nachzahlungEur: 240,
      });

      console.log(`\n===== ${fx.name} =====\nSUMMARY:\n${report.summary}\n\nEXPLANATIONS:\n` +
        report.explanations.map(e => `- [${e.ruleId}] ${e.text}`).join('\n') +
        `\n\nLETTER:\n${report.letterText || '(blanked → deterministic fallback)'}\n`);

      const allowed = new Set(fx.findings.map(f => f.ruleId));
      // 1:1 mapping to real findings
      for (const e of report.explanations) expect(allowed.has(e.ruleId)).toBe(true);
      // RDG: no certainty/prognosis anywhere
      expect(containsForbiddenClaim(report.summary)).toBe(false);
      for (const e of report.explanations) expect(containsForbiddenClaim(e.text)).toBe(false);
      // letter survived the guards and is well-formed (Sie letter). An empty letter here means
      // the model produced something the guards rejected (hallucinated deadline, ruleId leak,
      // malformed) → the prompt still needs work.
      expect(report.letterText).not.toBe('');
      expect(validateLetter(report.letterText)).toBe(true);
      // register heuristic: explanations AND summary should read Du, never formal Sie
      for (const e of report.explanations) expect(/\bSie\b/.test(e.text)).toBe(false);
      expect(/\b(Sie|Ihre|Ihrer|Ihren|Ihnen)\b/.test(report.summary)).toBe(false);
      // no invented late-delivery claim (unless a deadline finding exists), no leaked ruleId
      const hasDeadline = fx.findings.some(f => f.ruleId.toLowerCase().startsWith('deadline'));
      expect(letterAssertsUnsupportedDeadline(report.letterText, hasDeadline)).toBe(false);
      expect(letterLeaksRuleId(report.letterText)).toBe(false);
    }, 30_000);
  }
});
