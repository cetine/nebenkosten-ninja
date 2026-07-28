import type { UserInput } from '../engine/types';

/**
 * Stable, deterministic fingerprint of an analysed bill. Two analyses of the
 * SAME statement (identical figures) yield the same key; a different statement
 * yields a different key.
 *
 * This is what binds a paid unlock to ONE specific report: the entitlement is
 * stored under this key, so re-analysing the same bill stays free while a newly
 * uploaded (different) bill produces a new key that is not yet paid for. It is
 * not a security boundary — the report gate is client-side — only a reliable
 * identity for "the same bill".
 *
 * `receivedDate` (Zugangsdatum) is deliberately NOT part of the fingerprint: it
 * answers "wann kam die Abrechnung an", not "welche Abrechnung ist das" — the
 * positions, Wohnfläche, Zeitraum and Nachzahlung already determine that
 * uniquely. Including it would unlock-then-relock a paid report the moment the
 * date is filled in afterwards (e.g. via the calendar empty-state's "Zugangsdatum
 * nachtragen" flow), since that single field change would otherwise produce a
 * different key with no matching paid session.
 */
export function reportKey(input: UserInput): string {
  // Positions are order-independent: sort so a reordered-but-identical bill maps
  // to the same key.
  const positions = input.positions
    .map(p => `${p.id}:${p.category}:${p.customLabel ?? ''}:${p.amount}`)
    .sort()
    .join('|');

  const canonical = [
    positions,
    input.apartmentSizeSqm,
    input.persons,
    input.billingPeriodStart,
    input.billingPeriodEnd,
    input.nachzahlungEur ?? '',
    input.heatingConsumptionSharePercent ?? '',
    input.co2SplitShown ?? '',
  ].join('~');

  return cyrb53(canonical).toString(36);
}

/**
 * Pre-migration fingerprint formula, kept ONLY to recognise unlocks purchased
 * before `receivedDate` was removed from `reportKey` (commit f129d08). It
 * joins the SAME nine slots the original formula always joined with `~` —
 * `receivedDate ?? ''` sits between `billingPeriodEnd` and `nachzahlungEur`
 * even when there is no date — so every position after it shifts, and the
 * resulting hash differs from the current `reportKey` for ALL bills, not only
 * the ones that happen to have a Zugangsdatum. See migrateLegacyUnlock() in
 * payment/client.ts, and BEFUND 2 in
 * .superpowers/sdd/2026-07-28-fristen-kalender/final-fix-report.md.
 *
 * @deprecated Delete alongside migrateLegacyUnlock() once telemetry shows
 * legacy keys are no longer hit.
 */
export function legacyReportKey(input: UserInput): string {
  const positions = input.positions
    .map(p => `${p.id}:${p.category}:${p.customLabel ?? ''}:${p.amount}`)
    .sort()
    .join('|');

  const canonical = [
    positions,
    input.apartmentSizeSqm,
    input.persons,
    input.billingPeriodStart,
    input.billingPeriodEnd,
    input.receivedDate ?? '',
    input.nachzahlungEur ?? '',
    input.heatingConsumptionSharePercent ?? '',
    input.co2SplitShown ?? '',
  ].join('~');

  return cyrb53(canonical).toString(36);
}

/**
 * cyrb53 — a fast, well-distributed 53-bit string hash (public domain, by
 * bryc). Deterministic and dependency-free; ample collision resistance for
 * distinguishing bills.
 */
function cyrb53(str: string, seed = 0): number {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
