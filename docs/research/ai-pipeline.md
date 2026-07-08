# Nebenkosten Ninja — Technische Machbarkeit & Kosten der AI-Pipeline

## 1) Input-Formate & Extraktion

Claude verarbeitet PDFs nativ: Jede Seite wird **gleichzeitig als Text und als Bild** an das Modell gegeben — dadurch funktionieren digitale PDFs *und* Scans/Fotos ohne separate OCR-Stufe (Quelle: https://platform.claude.com/docs/en/build-with-claude/pdf-support). Limits: 32 MB pro Request, Standard-PDF ohne Passwort; Fotos gehen als Image-Block. Für die typischen 2–5 Seiten einer Betriebskostenabrechnung ist das unkritisch.

Strukturierte Extraktion (Kostenpositionen, Verteilerschlüssel, Zeitraum, Vorauszahlungen, Wohnfläche) ist per **Structured Outputs / `output_config.format` mit JSON-Schema** erzwingbar — das Modell liefert garantiert schema-valides JSON. Realistische Einschätzung (Schätzung, kein publizierter Benchmark für deutsche NK-Abrechnungen): digitale PDFs nahe 100 % Feldgenauigkeit, gute Scans hoch zuverlässig, Problemzonen sind schiefe Handyfotos, mehrspaltige Hausverwaltungs-Tabellen und handschriftliche Zusätze. Pflicht-Absicherung: **Summen-Plausibilisierung im Code** (Einzelpositionen ≈ Gesamtsumme, Nachzahlung = Kosten − Vorauszahlungen) — schlägt sie fehl, Re-Prompt oder manueller Hinweis an den Nutzer.

## 2) Architektur: Regel-Engine vs. LLM

**Deterministisch (Code, kostenlos, erklärbar, haftungsärmer):**
- Fristencheck § 556 Abs. 3 BGB (Zugang > 12 Monate nach Abrechnungszeitraum → Nachforderung ausgeschlossen)
- Blacklist nicht umlagefähiger Posten (Verwaltung, Instandhaltung, Reparaturen, Bankgebühren, Leerstand) als Keyword-/Kategorie-Matching auf den extrahierten Positionen
- Heizkostenverordnung: 50–70 % verbrauchsabhängige Abrechnung, 15 %-Kürzungsrecht bei reiner Flächenumlage
- Plausibilität €/m²/Monat je Kostenart gegen den DMB-Betriebskostenspiegel (statische Lookup-Tabelle, s. u.)
- Rechenprüfung: Umlageschlüssel-Arithmetik, Anteilsberechnung, Zeitraum = 12 Monate

**LLM (Claude):** (a) Extraktion PDF→JSON, (b) verständliche deutsche Erklärtexte pro Befund, (c) Musterbrief/Widerspruch an den Vermieter. **Kein LLM für die Rechtsbewertung selbst** — die Regeln liefern die Befunde, das LLM formuliert nur. Das minimiert Halluzinationsrisiko und macht Ergebnisse reproduzierbar/testbar.

## 3) Kosten pro Analyse

Preise (API, pro 1M Tokens): **Sonnet 4.6: $3 Input / $15 Output; Haiku 4.5: $1 / $5** (Quelle: Anthropic-Preisdokumentation, https://platform.claude.com/docs/en/pricing). Token-Bedarf PDF: laut Anthropic-Doku ~**7.000 Tokens für ein 3-seitiges PDF** im vollen Visual-Modus (~2.300/Seite); reine Textextraktion ~1.000 Tokens/3 Seiten.

Beispielrechnung 3-Seiten-Abrechnung, zweistufige Pipeline:

| Schritt | Modell | Input | Output | Kosten |
|---|---|---|---|---|
| Extraktion PDF→JSON | Haiku 4.5 | ~9k (PDF+Prompt) | ~1,5k | ~$0,017 |
| Erklärtexte + Musterbrief | Sonnet 4.6 | ~3k (JSON+Befunde) | ~2,5k | ~$0,047 |
| **Gesamt** | | | | **~$0,06–0,07 ≈ 6 €-Cent** |

Varianten: alles Haiku ≈ **3 US-Cent**, alles Sonnet ≈ **10–12 US-Cent**; 5-seitiger Scan (+~7k Input-Tokens) +1–2 Cent. **Prompt Caching** (stabiler Systemprompt + Few-Shot-Beispiele: Reads ~0,1× Preis) und **Batch API** (−50 %, aber asynchron) drücken das weiter. Bei einem Verkaufspreis von z. B. 9,90 € sind die AI-Kosten <1 % — die Marge wird von Stripe-Gebühren dominiert, nicht vom LLM. Empfehlung wie bei Vertragsklar: **Sonnet für Extraktion in der Validierungsphase** (Qualität zuerst), Downgrade-Test auf Haiku nach Aufbau eines Eval-Sets aus ~50 echten Abrechnungen.

## 4) Free-Tier-Stack: Limits & Fallstricke

- **Vercel Hobby: explizit nur nicht-kommerziell.** Die Fair-Use-Guidelines nennen ausdrücklich Billing-Integrationen (Stripe!) als kommerzielle Nutzung → sobald bezahlt wird, ist **Pro ($20/Monat) pflichtig** (https://vercel.com/docs/limits/fair-use-guidelines, https://vercel.com/docs/plans/hobby). Für die kostenlose Validierungsphase (Waitlist, Free-Checks) ist Hobby okay. Weiterer Fallstrick: Function-Timeouts — lange LLM-Calls streamen oder in Background-Jobs auslagern.
- **Supabase Free:** 500 MB DB, 1 GB File Storage, 50k MAU Auth — reicht locker. Kritischer Fallstrick: **Projekt pausiert nach 7 Tagen Inaktivität** und muss manuell reaktiviert werden (https://supabase.com/pricing). Workaround: Cron-Ping; sauber: Pro ($25/Monat) ab Launch. PDFs der Nutzer nur kurz speichern (DSGVO + Storage-Limit).
- **Stripe:** keine Fixkosten, pro Transaktion ~**1,5 % + 0,25 €** für EWR-Karten (https://stripe.com/pricing). Fallstrick Micropricing: bei 4,99 € sind das ~6,5 % Gebühr — Preispunkt eher 9–15 € oder Bundle (3 Checks).
- Realistische Gesamtinfrastruktur ab Monetarisierung: **~45 €/Monat fix** (Vercel Pro + Supabase Pro) + Cent-Beträge API — Break-even bei ~5 verkauften Checks/Monat (Schätzung).

## 5) Betriebskostenspiegel (DMB, Abrechnungsjahr 2024, veröffentlicht 18.12.2025)

Durchschnitt **2,67 €/m²/Monat** (+6 % ggü. 2023), „zweite Miete" bei allen Kostenarten bis **3,68 €/m²/Monat**; 80-m²-Wohnung ≈ 3.532,80 €/Jahr (https://mieterbund.de/aktuelles/meldungen/mieterbund-veroeffentlicht-aktuellen-betriebskostenspiegel-fuer-deutschland/). Einzelwerte in €/m²/Monat (via https://www.haufe.de/immobilien/verwaltung/betriebskostenspiegel-deutscher-mieterbund_258_639274.html):

| Kostenart | €/m²/Mon. | Kostenart | €/m²/Mon. |
|---|---|---|---|
| Heizung + Warmwasser | 1,32 (Spitze 2,18) | Gebäudereinigung | 0,21 |
| Hauswart | 0,32 | Aufzug | 0,20 |
| Versicherung | 0,31 | Grundsteuer | 0,18 |
| Wasser/Abwasser | 0,29 | Gartenpflege | 0,15 |
| Müll | 0,16 | Allgemeinstrom | 0,06 |
| Kabel/Antenne | 0,07 (−42 %, Ende Nebenkostenprivileg) | Straßenreinigung / Schornstein / Sonstige | 0,04 / 0,04 / 0,07 |

Datenbasis: tausende Abrechnungen, 12,4 Mio. m² (DMB-Pressemeldung, https://mieterbund.de/app/uploads/2025/12/20251218-2.pdf). Diese Tabelle gehört als statisches JSON in die Regel-Engine; Abweichung >~30 % über Durchschnitt → „Position prüfen"-Flag mit Erklärtext.

## Key Facts

- Claude verarbeitet PDFs nativ als Text+Bild pro Seite — Scans/Fotos ohne separate OCR-Stufe; Structured Outputs erzwingen schema-valides JSON.
- 3-seitiges PDF ≈ ~7.000 Input-Tokens (Anthropic-Doku); Abrechnungen mit 2–5 Seiten sind problemlos in einem Call verarbeitbar.
- API-Preise: Sonnet 4.6 $3/$15, Haiku 4.5 $1/$5 pro 1M Tokens; Prompt Caching −90 % auf Cache-Reads, Batch API −50 %.
- **Kosten pro Check: ~3–12 US-Cent** je nach Modellmix; bei 9,90 € Verkaufspreis <1 % AI-Kostenanteil.
- Architektur-Split: Regel-Engine für Fristen (§ 556 BGB), Blacklist, HeizkostenV-Quote und €/m²-Plausibilität; LLM nur für Extraktion, Erklärtexte, Musterbrief.
- **Vercel Hobby verbietet kommerzielle Nutzung explizit** (inkl. Stripe-Integration) → ab Monetarisierung Pro ($20/Mon.) nötig.
- Supabase Free (500 MB DB, 50k MAU) reicht für die Validierung, pausiert aber nach 7 Tagen Inaktivität.
- Stripe: ~1,5 % + 0,25 € (EWR-Karten) — bei <5 € Preispunkt frisst die Fixgebühr die Marge; 9–15 € oder Bundles wählen.
- DMB-Betriebskostenspiegel 2024 (neueste Ausgabe, 12/2025): Ø 2,67 €/m²/Monat, Heizung/Warmwasser 1,32 €, „zweite Miete" bis 3,68 €.
- Fixe Infra-Kosten ab Launch ~45 €/Monat (Schätzung) — Break-even bei ~5 Checks/Monat.