# Plan: Excel-Import · Junk-Vorabcheck · freie KI-Erst-Erkennung (2026-07-28)

Entscheidungen:
- Excel: **nativer .xlsx/.csv-Upload** (clientseitig), PDF bleibt Direkt-Parsing. Kein PDF→Excel.
- Junk-Check: **nur KI-/Token-Pfade sperren** (manuelle Eingabe bleibt), + serverseitige Sperre.
- KI-Reichweite: **freie KI-Erst-Erkennung vor der Paywall**, abgesichert durch den Vorabcheck (Kostenbremse) + Rate-Limit.

## Phase 1 — Vorabcheck (Kostenbremse) — FOUNDATION
- [ ] `api/_lib/looksLikeStatement.ts`: gewichtete Keyword-Heuristik `looksLikeStatement(text) → {plausible, score, matched}` (0 Tokens, client + server).
- [ ] Tests: echte Abrechnung besteht, Schrott (Rechnung/Lorem/leer) fällt durch; Schwellwert getunt.
- [ ] Server-Guard in `api/ocr-extract.ts`: vor Modell-Aufruf ablehnen (`422 not_a_statement`) wenn nicht plausibel → keine Tokens bei Schrott.
- [ ] Client-Gate in `PdfUpload.tsx`: OCR-KI-Angebot nur bei plausibler Abrechnung, sonst Hinweis (de.pdf.notAStatement).

## Phase 2 — freie KI-Erst-Erkennung vor Paywall
- [ ] Nach Upload, wenn deterministisches Parsing wenig/nichts findet: freien Button „Mit KI erkennen" anbieten (auch Text-PDFs, nicht nur Scans) — gated durch Vorabcheck.
- [ ] Rate-Limit für `api/ocr-extract` (Supabase-REST wie analytics.ts: tageweiser Zähler pro IP) → Kostenobergrenze.
- [ ] Damit KI-Erkennung „immer verfügbar" wenn plausibel (adressiert „wird nicht immer angezeigt").

## Phase 3 — Excel/CSV-Upload
- [ ] Excel/CSV clientseitig lesen (lazy-geladene Lib), Spalten (Bezeichnung/Betrag) erkennen → `ExtractedStatement` (Kategorisierung wiederverwenden).
- [ ] Upload-UI akzeptiert zusätzlich `.xlsx/.xls/.csv`.
- [ ] Vorabcheck greift auch für Excel-Text vor jeder KI.
- [ ] Tests für Parsing + Kategorisierung.

## Abschluss
- [ ] tsc + vitest + build grün; commit je Phase.
- [ ] Deploy erst nach Checkpoint/Freigabe (Live-Zahlungsprodukt).

## Review
(wird nach Umsetzung ergänzt)
