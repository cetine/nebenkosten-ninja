/**
 * Prefers an already-present value over a freshly extracted one.
 *
 * Used where an asynchronous extraction (PDF parse, OCR, AI re-extraction)
 * must never silently overwrite something the user already entered by hand —
 * most importantly the Zugangsdatum, which a legal deadline (Einwendungsfrist)
 * depends on. `handleAiApply` already followed this rule; `handlePdfExtracted`
 * did not, so the "KI-Erkennung nachträglich" flow could let a model's guess
 * replace a human-read date after the user had already typed it (BEFUND 9,
 * see .superpowers/sdd/2026-07-28-fristen-kalender/final-fix-report.md).
 */
export function preferExisting(existing: string, extracted: string): string {
  return existing || extracted;
}
