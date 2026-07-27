/**
 * Deterministic guardrails for the paid AI report (see
 * docs/superpowers/specs/2026-07-24-ai-analysis-optimization-design.md).
 *
 * The rule engine is the only source of legal verdicts; these functions make the cheap
 * model's output provably safe no matter what it returns:
 *  - explanations are pinned to known finding ruleIds and scrubbed of certainty claims;
 *  - a letter that lacks its required anchors or makes a prognosis is rejected, so the
 *    client falls back to the deterministic generateLetter() output.
 */

const EXPLANATION_TEXT_MAX = 600;
const LETTER_MIN = 400;
const LETTER_MAX = 6000;

/** Anchors every valid Widerspruch must contain (besides §259 / Belegeinsicht, checked separately). */
const LETTER_REQUIRED = ['556', '[Ihr Name]', 'Mit freundlichen Grüßen'] as const;

/**
 * Outcome-certainty / prognosis phrasings that violate the RDG guardrail. Proximity-aware
 * (German separates the verb from "zurück": "Du bekommst 120 € zurück"), and deliberately
 * clause-scoped ([^.!?\n]) so a match cannot span sentence boundaries. Conservative and
 * specific — legitimate finding language ("nicht umlagefähig", "Vorbehalt der Rückforderung",
 * "Ob ein Betrag zurückzuzahlen ist") is intentionally NOT matched. Tune with the eval harness.
 */
const FORBIDDEN_PATTERNS: readonly RegExp[] = [
  // "du bekommst/erhältst … zurück", "Sie bekommen/erhalten … zurück" (money-back certainty)
  /\b(bekommst|bekommen|erhältst|erhalten|kriegst|kriegen)\b[^.!?\n]{0,40}zurück/i,
  // "wird (dir/Ihnen/der Betrag) erstattet / zurückerstattet / zurückgezahlt"
  /\bwird\b[^.!?\n]{0,40}\b(erstattet|zurückerstattet|zurückgezahlt)\b/i,
  // "Anspruch auf Rückzahlung / Rückerstattung"
  /anspruch auf rück/i,
  // "steht dir/Ihnen (ein Betrag) zu" (entitlement certainty)
  /\bsteht\b[^.!?\n]{0,30}\b(dir|ihnen)\b[^.!?\n]{0,15}\bzu\b/i,
  // outright guarantee
  /\bgarantiert\b/i,
];

export type RawExplanation = { ruleId: string; text: string };

export function containsForbiddenClaim(text: string): boolean {
  return FORBIDDEN_PATTERNS.some(pattern => pattern.test(text));
}

export function sanitizeExplanations(
  explanations: unknown,
  allowedRuleIds: readonly string[],
): Array<{ ruleId: string; text: string }> {
  if (!Array.isArray(explanations)) return [];

  const allowed = new Set(allowedRuleIds);
  // prefix (before ':') -> ruleId, only when unique, to recover minor model mangling.
  const prefixIndex = new Map<string, string | null>();
  for (const id of allowedRuleIds) {
    const prefix = id.split(':')[0];
    prefixIndex.set(prefix, prefixIndex.has(prefix) ? null : id);
  }

  const out: Array<{ ruleId: string; text: string }> = [];
  const used = new Set<string>();
  for (const entry of explanations) {
    if (!entry || typeof entry !== 'object') continue;
    const rawId = (entry as RawExplanation).ruleId;
    const text = (entry as RawExplanation).text;
    if (typeof rawId !== 'string' || typeof text !== 'string' || !text.trim()) continue;

    let ruleId: string | undefined;
    if (allowed.has(rawId)) ruleId = rawId;
    else {
      const mapped = prefixIndex.get(rawId.split(':')[0]);
      if (mapped) ruleId = mapped;
    }
    if (!ruleId || used.has(ruleId)) continue;
    if (containsForbiddenClaim(text)) continue;

    used.add(ruleId);
    out.push({ ruleId, text: text.slice(0, EXPLANATION_TEXT_MAX) });
    if (out.length >= allowedRuleIds.length) break;
  }
  return out;
}

export function validateLetter(letterText: unknown): boolean {
  if (typeof letterText !== 'string') return false;
  if (letterText.length < LETTER_MIN || letterText.length > LETTER_MAX) return false;
  if (!LETTER_REQUIRED.every(anchor => letterText.includes(anchor))) return false;
  if (!(letterText.includes('259') || letterText.includes('Belegeinsicht'))) return false;
  if (containsForbiddenClaim(letterText)) return false;
  return true;
}

/**
 * Late-delivery language the model must use ONLY when a deadline finding exists. § 556 Abs. 3
 * S. 3 BGB (Ausschluss der Nachforderung bei verspäteter Abrechnung) is distinct from the
 * S. 5 objection clause that opens every letter — the trailing "3" keeps them apart.
 */
const LATE_DELIVERY_PATTERNS: readonly RegExp[] = [
  /versp[äa]tet/i,                       // verspätet(er) Zugang / Zustellung
  /556\s*abs\.?\s*3\s*s\.?\s*3/i,        // § 556 Abs. 3 S. 3
  /556\s*abs\.?\s*3\s*satz\s*3/i,        // § 556 Abs. 3 Satz 3
];

/**
 * True when the letter asserts a verspäteter-Zugang / § 556 Abs. 3 S. 3 claim that no finding
 * supports — an RDG-relevant hallucination (the model inventing a legal argument). Callers pass
 * whether a deadline finding is actually present.
 */
export function letterAssertsUnsupportedDeadline(letterText: string, hasDeadlineFinding: boolean): boolean {
  if (hasDeadlineFinding) return false;
  return LATE_DELIVERY_PATTERNS.some(pattern => pattern.test(letterText));
}

/** True when an internal ruleId leaked into the user-facing letter (must never happen). */
export function letterLeaksRuleId(letterText: string): boolean {
  return /ruleid/i.test(letterText);
}

/**
 * Removes leaked internal ruleId tokens from a letter. A leak is cosmetic, not an RDG risk, so
 * the caller strips it and keeps the letter rather than discarding an otherwise-good draft.
 */
export function stripRuleIds(letterText: string): string {
  return letterText
    .replace(/\s*\(\s*(?:ruleId|rule id)\s*:\s*[^)]*\)/gi, '') // "(ruleId: deadline:Abrechnung)"
    .replace(/\s*[–-]\s*ruleId\s*:\s*\S+/gi, '')               // "– ruleId: x"
    .replace(/\bruleId\s*:\s*\S+/gi, '')                       // bare "ruleId: x"
    .replace(/[ \t]{2,}/g, ' ');
}
