# Monetarisierung & Unit Economics — Nebenkosten Ninja

## 1) Zahlungsbereitschaft & Preisanker (verifiziert)

**Direkte Wettbewerber (menschliche/hybride Prüfung):**
- **Mineko** (Marktführer, >149.000 geprüfte Abrechnungen): „Wohnung Light" **49 €** (bis 50 m²), „Pro" **69 €** (bis 100 m²), „Premium" **89 €** (unbegrenzt, 24h, persönliche Beratung) — jeweils einmalig, inkl. Prüfbericht + Widerspruchsschreiben. Kostenlos für Kunden bestimmter Rechtsschutzversicherer (ARAG, DEVK, LVM, R+V). [mineko.de](https://www.mineko.de/nebenkostenabrechnung-pruefen-lassen-wohnung)
- **KI-/Digital-Wettbewerber (Achtung, existieren bereits!):** MieterGenie ab **24,95 €** mit Gratis-Erstcheck ([mietergenie.de](https://mietergenie.de/)), mein-nebenkostenrechner.de Report ab **9,90 €**, nebenkosten-assistent.de ab **9,99 €**. Der Freemium-KI-Ansatz ist also validiert, aber noch ohne dominanten Anbieter.

**Indirekte Alternativen:**
- **Mieterverein/DMB:** je nach Ortsverein ca. **60–99 €/Jahr** plus Aufnahmegebühr 15–25 €, oft 2 Jahre Mindestlaufzeit (Köln 99 €, Nürnberg 99 €, Mieterschutzbund 86 €, Siegerland 84 €). [kostencheck.de](https://kostencheck.de/deutscher-mieterbund-kosten), [mieterverein-koeln.de](https://www.mieterverein-koeln.de/en/become-a-member/contribution-bank-details/)
- **Anwalt-Erstberatung:** gesetzlich gedeckelt nach § 34 RVG auf **190 € netto = 226,10 € brutto** für Verbraucher. [gesetze-im-internet.de](https://www.gesetze-im-internet.de/rvg/__34.html), [anwalt.de](https://www.anwalt.de/rechtstipps/kosten-der-anwaltlichen-erstberatung-und-beratung-fuer-verbraucher-242881.html)

**ROI-Story (Kern des Pitches):** Mineko beziffert die durchschnittliche Überzahlung auf **317 €**; die Mineko-Studie 2026 nennt sogar 565 € (Eigenangabe, Marketingzahl) bei **86–90 % fehlerhaften Abrechnungen**; der Mieterbund spricht konservativer von ~jeder zweiten fehlerhaften Abrechnung. Realistischer Claim: „Im Schnitt 200–400 € zu viel gezahlt" — belegbar mit Bandbreite. [mineko.de/ratgeber](https://www.mineko.de/ratgeber/nebenkostenabrechnung-2026) → Ein 19–29-€-Produkt hat ein glaubwürdiges 10x-ROI-Versprechen.

## 2) Preismodell-Optionen

Kauffrequenz ist **1x/Jahr** (Abrechnung kommt jährlich) → **Abo scheidet aus** (Churn nach Monat 1 wäre strukturell). Passend sind:
- **Freemium + Einmalkauf (empfohlen):** Gratis-Quick-Check (Upload → Score + formale Fehler angeteasert) als Lead-Magnet → bezahlter Detail-Report.
- **Zwei-Stufen-Paid:** Report (formale + inhaltliche Prüfung) vs. Premium (inkl. Widerspruchs-Musterbrief, Fristenrechner). Vorsicht: Der Musterbrief IST der Kaufgrund — ihn abzuspalten drückt die Conversion der Basisstufe.
- **Erfolgsbasiert** (X % der Rückerstattung): rechtlich heikel (RDG-Nähe, Inkasso-Registrierung) und operativ schwer messbar — nicht für den Launch.

## 3) Unit Economics

Kostenblöcke pro **bezahltem** Check: KI ~0,05–0,20 € (PDF-Extraktion + Analyse), Stripe **1,5 % + 0,25 €** (EU-Karten). Free-Tier-Ballast: bei 3 % Conversion ~33 Gratis-Checks pro Verkauf → mit billigem Modell (~0,02 €/Quick-Check) ~0,7 € „CAC-Kosten" pro Sale (Schätzung). Infrastruktur auf Free-Tier ≈ 0 €.

| Preis (brutto) | netto (19 % USt)* | Stripe | KI (paid+free) | **DB/Verkauf** |
|---|---|---|---|---|
| 9 € | 7,56 € | 0,39 € | ~0,9 € | **~6,3 €** |
| 19 € | 15,97 € | 0,54 € | ~0,9 € | **~14,5 €** |
| 29 € | 24,37 € | 0,69 € | ~0,9 € | **~22,8 €** |
| 49 € | 41,18 € | 0,99 € | ~0,9 € | **~39,3 €** |

*Unter Kleinunternehmerregelung (§ 19 UStG, seit 2025 bis 25.000 € Vorjahresumsatz) entfällt die USt anfangs → DB entsprechend höher (bei 29 €: ~27,4 €).

**Verkäufe/Monat für Umsatzziele (bei 29 €, DB ~23 €; Schätzung):**
- **1.000 €/Monat:** ~44 Verkäufe (≈1,5/Tag) → bei 3 % Conversion ~1.450 Gratis-Checks/Monat
- **5.000 €/Monat:** ~220 Verkäufe → ~7.300 Gratis-Checks
- **10.000 €/Monat:** ~435 Verkäufe → ~14.500 Gratis-Checks

Deckungsbeitragsquote ~80–95 % — der Engpass ist ausschließlich **Traffic**, nicht Marge. Saisonalität beachten: Abrechnungen kommen geballt ca. Q4–Q2 (Abrechnungsfrist 12 Monate nach Periodenende).

## 4) Conversion-Benchmarks

Freemium→Paid bei Consumer-/Self-Serve-Tools: **2–5 % Standard**, Top-Performer 5–10 %; ein Viertel der Produkte bleibt unter 2,5 %. [firstpagesage.com](https://firstpagesage.com/seo-blog/saas-freemium-conversion-rates/), [withdaydream.com](https://www.withdaydream.com/library/insights/freemium-conversion-rate) Für Nebenkosten Ninja spricht der hohe Leidensdruck (Nachzahlung liegt auf dem Tisch) + konkretes ROI-Versprechen für das obere Ende — Planung konservativ mit 3 %.

## 5) Upsell-/Zusatzumsatz-Ideen

1. **Mehrjahres-Vergleich** (+9–14 €): Kostensteigerungen über Jahre erkennen — Daten liegen nach Jahr 2 ohnehin vor, treibt Wiederkauf.
2. **Vermieter-Version:** „Abrechnung rechtssicher erstellen/prüfen" — höhere Zahlungsbereitschaft (B2B-nah, 29–79 €); Wettbewerber nebenkosten-assistent.de zeigt Nachfrage (ab 17,99 €).
3. **White-Label/API für Mietervereine & Rechtsschutzversicherer:** Minekos ARAG-Deal beweist das Modell — B2B2C als Skalierungspfad ab Traktion.
4. **Affiliate:** Strom-/Gaswechsel (Provision ~40–100 €/Wechsel, Schätzung), Mietrechtsschutz-Versicherung (Lead-Provisionen) — perfekter Kontext direkt nach dem Report.

## Empfehlung: Launch-Preismodell

**Freemium + ein einziger Paid-Tier: Gratis-Quick-Check → „Ninja-Report" für 29 € einmalig** (inkl. Detail-Prüfbericht, Widerspruchs-Musterbrief, Fristen-Check). Begründung: (a) 40 % unter Minekos Einstiegspreis, aber deutlich über den 9,90-€-Billiganbietern — positioniert als „fast Mineko-Qualität, sofort, zum halben Preis"; (b) ein einziger Tier maximiert Conversion-Klarheit (kein Choice-Paralysis-Risiko beim 1x/Jahr-Kauf); (c) 10x-ROI-Story gegen die 317-€-Durchschnittsüberzahlung; (d) DB ~23–27 € erlaubt sogar bezahlte Akquise. A/B-Test 19 € vs. 29 € in Woche 1–4; Premium-Tier (49 €, mit Mehrjahres-Vergleich/Priorität) erst nach Validierung nachschieben.

## Key Facts

- Mineko: 49/69/89 € einmalig, >149.000 Prüfungen, Widerspruchsschreiben inklusive ([mineko.de](https://www.mineko.de/nebenkostenabrechnung-pruefen-lassen-wohnung))
- KI-Konkurrenz existiert schon: MieterGenie ab 24,95 €, Billiganbieter ab 9,90 €
- Mieterverein: 60–99 €/Jahr + Aufnahmegebühr, oft 2 Jahre Bindung
- Anwalt-Erstberatung: gedeckelt auf 226,10 € brutto (§ 34 RVG)
- Fehlerquote: DMB ~50 %, Mineko-Eigenangabe 86–90 %; Ø-Überzahlung ~317 € (Mineko)
- Abo ungeeignet: Kauffrequenz 1x/Jahr → Einmalkauf-Freemium
- Deckungsbeitrag bei 29 €: ~23 € (mit USt) bis ~27 € (Kleinunternehmer) = >80 % Marge
- 1k/5k/10k € Monatsumsatz ≈ 44/220/435 Verkäufe ≈ 1.450/7.300/14.500 Gratis-Checks bei 3 % Conversion (Kalkulation)
- Freemium-Benchmark: 2–5 % Conversion, Top 5–10 %
- Empfehlung: Gratis-Quick-Check → Ninja-Report 29 € (Single-SKU), A/B 19 vs. 29 €, White-Label an Versicherer/Vereine als Phase 2