/**
 * Zero-token heuristic: does this extracted text plausibly look like a German
 * Nebenkosten-/Betriebskostenabrechnung?
 *
 * It gates the AI extraction paths so junk uploads never reach the model — the
 * client hides the "recognise with AI" button, and the server rejects the call
 * as a backstop. The SAME rule runs on both sides (src imports this from api,
 * like pricing.ts), so client and server never disagree.
 *
 * Deliberately lenient: it only needs to tell "a utility statement" apart from
 * "a phone bill / random PDF / gibberish", not to validate correctness.
 */

type Marker = { re: RegExp; weight: number };

// Distinct markers; a real statement hits several, unrelated documents almost none.
const MARKERS: Marker[] = [
  // Strong, domain-defining terms
  { re: /nebenkosten/i, weight: 2 },
  { re: /betriebskosten/i, weight: 2 },
  { re: /abrechnungszeitraum|abrechnungsjahr|nutzungszeitraum/i, weight: 2 },
  { re: /umlage(n)?(schl[uü]ssel)?/i, weight: 2 },
  { re: /vorauszahlung/i, weight: 2 },
  { re: /heizkosten|heizkostenabrechnung/i, weight: 2 },
  { re: /betrkv|heizkostenv|co2kostaufg|§\s?556/i, weight: 2 },
  // Medium structural terms
  { re: /nachzahlung|guthaben/i, weight: 1 },
  { re: /wohnfl[aä]che|nutzfl[aä]che/i, weight: 1 },
  { re: /gesamtkosten|ihr anteil|kostenanteil|anteil\b/i, weight: 1 },
  { re: /\bm²|\bm2\b|\bqm\b/i, weight: 1 },
  { re: /\babrechnung\b/i, weight: 1 },
  // Typical cost lines (each a weak signal on its own)
  { re: /grundsteuer/i, weight: 1 },
  { re: /m[uü]llabfuhr|m[uü]llbeseitigung|abfall/i, weight: 1 },
  { re: /hausmeister|hauswart/i, weight: 1 },
  { re: /geb[aä]udereinigung|hausreinigung|treppenhausreinigung/i, weight: 1 },
  { re: /gartenpflege|gr[uü]nanlage/i, weight: 1 },
  { re: /stra[sß]enreinigung|winterdienst/i, weight: 1 },
  { re: /warmwasser|kaltwasser|abwasser|entw[aä]sserung/i, weight: 1 },
  { re: /allgemeinstrom|hausstrom/i, weight: 1 },
  { re: /aufzug|fahrstuhl/i, weight: 1 },
  { re: /geb[aä]udeversicherung|sach-\s?und\s?haftpflicht/i, weight: 1 },
  { re: /schornsteinfeger/i, weight: 1 },
  { re: /kabel(anschluss|geb[uü]hr|tv)|breitband/i, weight: 1 },
];

/** Distinct-marker weight sum required to treat the text as a plausible statement. */
export const STATEMENT_THRESHOLD = 4;

export type StatementLikelihood = {
  plausible: boolean;
  score: number;
  /** Human-readable marker sources that matched (for telemetry/debugging). */
  matched: string[];
};

export function looksLikeStatement(text: string): StatementLikelihood {
  if (!text || text.trim().length < 40) {
    return { plausible: false, score: 0, matched: [] };
  }
  let score = 0;
  const matched: string[] = [];
  for (const { re, weight } of MARKERS) {
    if (re.test(text)) {
      score += weight;
      matched.push(re.source);
    }
  }
  return { plausible: score >= STATEMENT_THRESHOLD, score, matched };
}
