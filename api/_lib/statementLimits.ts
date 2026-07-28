/**
 * Statement-length cap shared between the client (src/pdf/extractPdf.ts,
 * src/pdf/ocrPdf.ts — caps the raw text kept for the optional AI paths) and
 * the server (api/_lib/ai.ts — rejects longer input with 400). ONE source of
 * truth so the two can't drift again: they used to disagree (client capped at
 * 150,000 chars, server rejected above 60,000), so any statement in between
 * always failed with 400 on both AI paths.
 *
 * Deliberately its own file rather than living in ai.ts: ai.ts reads
 * `process.env` and pulls in other server-only modules, which the client's
 * TypeScript project (tsconfig.app.json) doesn't type-check against (no
 * Node types there — unlike pricing.ts / looksLikeStatement.ts, which are
 * already safely shared this way because they never touch `process`). This
 * file has zero dependencies, so it can be imported from the browser bundle
 * without dragging any of that in.
 */
export const MAX_STATEMENT_CHARS = 60_000;
