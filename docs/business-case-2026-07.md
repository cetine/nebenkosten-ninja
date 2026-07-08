# Business Case v2 — Nebenkosten-Ninja (Stand: Juli 2026)

Basis: 8-Agenten-Marktforschung vom 07.07.2026 (alle Quellen in `docs/research/`).
Ersetzt die Zahlen in `BUSINESS_PLAN.md` (Juni 2026), dessen Kanal-Playbook weiter gilt.

## 1. Executive Summary

Nebenkosten-Ninja überträgt das Vertragsklar-Playbook (Upload → Instant-Check → Einmalkauf,
ohne Registrierung) auf die Nebenkostenabrechnung: ~20 Mio. Abrechnungen/Jahr, laut
Mieterbund ist **mindestens jede zweite fehlerhaft** (Mineko: 93 % bei Selbstselektion),
Ø-Überzahlung **317–565 €**. Das Produkt ist **fertig gebaut, getestet und live**
(nebenkosten-ninja.vercel.app) — mit einem strukturellen Vorteil gegenüber allen
Wettbewerbern: Die Analyse läuft **komplett im Browser** (0 € Grenzkosten, stärkstes
DSGVO-Argument im Markt).

**Empfehlung: GO als schlankes Saisongeschäft.** Downside minimal (~45 €/Monat Fixkosten
ab Monetarisierung), Upside real (45–120k € Umsatz in Jahr 1 bei Saison-Traffic), aber das
Zeitfenster gegen KI-Newcomer (Lena, MieterGenie & Co.) schließt sich — Launch-Härtung
**vor September 2026**, damit SEO zum Q4-Peak greift.

## 2. Markt

| Kennzahl | Wert | Quelle |
|---|---|---|
| Mieterhaushalte DE | >21 Mio. (52,8 % der Bevölkerung) | Destatis / DMB |
| Abrechnungen/Jahr | ~20 Mio. (Schätzung) | abgeleitet |
| Fehlerquote | ~50 % (DMB 2025: 53 %) · 93 % (Mineko, selektionsverzerrt) | DMB / t-online |
| Ø-Überzahlung | 317 € (Mineko konservativ) bis 565 € (Mineko 2026) | mineko.de |
| Betriebskosten | Ø 2,67 €/m²/Monat, „zweite Miete" bis 3,68 € | DMB Spiegel 2024 (12/2025) |
| TAM / SAM / SOM J1 | ~580 Mio. € / 10–15 Mio. € / 45–120k € | Synthese (docs/research/synthese.md) |

**Saisonalität:** Abrechnungen kommen geballt Q4–Q2 (12-Monats-Frist nach Kalenderjahr-Ende).
Die 12-Monats-**Einwendungsfrist** macht die Nachfrage trotzdem ganzjährig. Content muss
ab September stehen.

## 3. Wettbewerb & Lücke

| Anbieter | Preis | Speed | Schwäche |
|---|---|---|---|
| Mineko (Marktführer, 149k+ Prüfungen) | 49–89 € | ~5 Tage | teuer, langsam; Warentest-Kritik |
| Conny (Inkasso-Modell, BGH-bestätigt) | kostenlos + Erfolgsprovision | Tage | Nebenkosten nur Randprodukt |
| Mieterverein | 60–120 €/Jahr (+Aufnahme, 2 J. Bindung) | Wochen | analog, Termine |
| Lena (mein-nebenkostenrechner.de) | 9,90 € | <60 Sek. | keine Marke, keine Reviews |
| MieterGenie / Nebenkosten-Assistent | 24,95 € / 9,99 € | schnell | jung, ohne Trust |
| Mieterverein Hamburg KI-Check | kostenlos | schnell | nur regional beworben |
| **Nebenkosten-Ninja** | **5 € (→ 9,90 € empfohlen)** | **60 Sek.** | keine Marke (noch) |

**Lücke:** Instant-Check < 20 € mit Freemium-Teaser + Widerspruchsbrief. Lena besetzt sie
bereits — aber ohne Marke/Bewertungen. Unsere Differenzierung: (a) **Privacy-USP**
„verlässt den Browser nicht" (einzigartig, alle anderen laden hoch), (b) deterministische,
nachvollziehbare Regeln mit Paragrafen statt LLM-Blackbox, (c) Cross-Selling mit
Vertragsklar (Mietvertrag ↔ Nebenkosten = derselbe Kunde), (d) Stiftung-Warentest-Kritik
an Mineko („teuer") als Positionierungshebel.

## 4. Rechtsrahmen (Kurzfassung, Details: docs/research/recht.md)

- **RDG:** Erlaubnisfrei bleibt, wer formale/rechnerische Checks automatisiert, Auffälligkeiten
  *benennt* und nur *allgemeine* Rechtsinfo liefert. Unser Produkt ist genau so gebaut
  (deterministische Regel-Engine, keine Einzelfall-Empfehlung, kein LLM in der Bewertung) —
  näher am zulässigen Smartlaw-Modell (BGH I ZR 113/20) als jeder KI-Wettbewerber.
  Disclaimer heilen nichts; die Produktarchitektur ist die Absicherung.
- **Widerspruchsbrief:** Mustervorlage mit [Platzhaltern], die der Nutzer selbst ausfüllt und
  versendet (wie ein Formularhandbuch) — bewusst KEINE Übernahme der Durchsetzung.
  ⚠️ Einzige echte NO-GO-Schwelle laut Synthese: Vor Skalierung (>1.000 Verkäufe) das
  Widerspruchs-Feature anwaltlich prüfen lassen (~300–500 €, Fachanwalt Legal Tech).
- **Prüfkatalog abgedeckt:** §556 Abs. 3 BGB (beide 12-Monats-Fristen), §2 BetrKV
  (Umlagefähigkeit), HeizkostenV §7/§12 (50–70 %, 15 % Kürzung — NEU), CO2KostAufG
  (Stufenmodell — NEU), TKG-Novelle (Kabel-TV), Wirtschaftlichkeitsgebot via Spiegel-Benchmark.
- **DSGVO:** Client-seitige Analyse = minimale Angriffsfläche; kein AVV nötig, solange kein
  Server-Upload existiert. Bei späterem KI-Modus: Anthropic-API-DPA + Consent.

## 5. AI-Strategie („mit AI oder nicht?")

**Heute bewusst OHNE Laufzeit-KI — das ist ein Feature, kein Mangel:**

| | Aktuell: Regel-Engine im Browser | Alternative: LLM-Pipeline (Claude) |
|---|---|---|
| Grenzkosten/Check | **0 €** | 3–12 US-Cent (Haiku/Sonnet-Mix) |
| Datenschutz | „verlässt den Browser nicht" (USP!) | Upload + AVV + Consent nötig |
| RDG-Risiko | niedrig (Smartlaw-analog) | Grauzone (KI-Einzelfallbewertung) |
| Erklärbarkeit | jede Regel mit Paragraf | Halluzinationsrisiko |
| Schwäche | Regex-Parser scheitert an Scans/Fotos | liest auch Scans/Fotos/Tabellen |

**Phase 2 (nach Traktion, optional): „KI-Turbo" als Opt-in** — Claude-PDF-Extraktion nur
für die Datenübernahme (nicht die Bewertung!), wenn der lokale Parser scheitert. Explizite
Einwilligung, 24h-Löschung, ~2–5 Cent/Nutzung. Bewertung bleibt deterministisch — damit
bleiben RDG-Position und Erklärbarkeit intakt, aber Scan-/Foto-Uploads (der häufigste
Realfall!) funktionieren. Eval-Set vorher: 50 echte Abrechnungen, ≥90 % Feldgenauigkeit.
**Phase 3:** LLM-generierte Erklärtexte/Report-PDF (kosmetisch, unkritisch).

## 6. Preis & Unit Economics

Aktuell live: 5 €. **Empfehlung: 9,90 €** (Telegram-Frage an Enver läuft):

| Preis | Stripe (1,5 %+0,25 €) | DB/Verkauf* | Verkäufe für 1.000 €/Mon. |
|---|---|---|---|
| 5,00 € | 0,33 € (6,5 %!) | 4,67 € | 214 |
| **9,90 €** | 0,40 € | **9,50 €** | **105** |
| 19,90 € | 0,55 € | 19,35 € | 52 |

*Kleinunternehmerregelung §19 UStG (bis 25k €), 0 € Grenzkosten.
Begründung 9,90 €: Parität mit Lena/Nebenkosten-Assistent, 80 % unter Mineko, immer noch
32x-ROI gegen Ø-Überzahlung 317 €. A/B-Test 14,90/19,90 € nach ersten 50 Verkäufen.
Fixkosten ab Monetarisierung: **Vercel Pro 20 $/Monat ist PFLICHT** (Hobby verbietet
kommerzielle Nutzung explizit — aktuell ein ToS-Risiko!) + Domain ~10 €/Jahr.
Break-even: **3–5 Verkäufe/Monat.**

Conversion-Benchmark Freemium→Paid: 2–5 % (Planung: 3 %).
Umsatzpfad: 1.000 €/Mon. ≈ 105 Verkäufe ≈ 3.500 Gratis-Checks ≈ 14.000 Besucher (25 % Check-Rate).

## 7. Go-to-Market (Reihenfolge = Hebel)

1. **SEO (JETZT LIVE):** 5 Ratgeber-Seiten deployed (`/ratgeber/*` + Sitemap): prüfen,
   Frist, nicht-umlagefähig, €/m²-Vergleich, Widerspruch. Nächste Stufe: Search Console
   anmelden, dann monatlich 2 Long-Tail-Seiten (je Kostenart aus benchmarks.ts generierbar).
2. **Launch-Woche (0 €):** Reddit r/Finanzen + r/wohnen (Show-off-Format), gutefrage.net-
   Antworten, „Mieter helfen Mietern"-Gruppen.
3. **TikTok/Reels ab September:** Skripte direkt aus den Regel-Texten („3 Posten, die dein
   Vermieter dir nicht berechnen darf", „Diese Frist macht deine Nachzahlung ungültig").
   Vorbilder: @finanznerd, @sogehtrecht.
4. **Data-PR (Q4):** anonymisierte Auswertung „X % der geprüften Abrechnungen fehlerhaft,
   Ø Y € strittig" über openPR + Lokalredaktionen — exakt Minekos Playbook.
5. **Phase 2 B2B2C:** White-Label/Embed für Mietervereine, Umzugsportale; Anwalts-Lead-Verkauf
   (10–30 €/Lead) bei Score < 40 — perspektivisch wertvoller als der 9,90-€-Kauf.
6. **Kein Google Ads** vor Preiserhöhung + Upsells (CPC-Rechnung geht bei DB < 10 € nicht auf).

**Funnel-Messung (jetzt eingebaut):** Vercel Analytics mit virtuellen Routen
`/` → `/check` → `/ergebnis`; UTM-Tags auf allen Ratgeber-CTAs (`utm_source=ratgeber`).

## 8. Risiken & Kill-Kriterien

| Risiko | Mitigation |
|---|---|
| RDG-Grauzone Widerspruchs-Generator | Mustervorlagen-Framing (umgesetzt); anwaltliche Prüfung vor Skalierung |
| Lena & Co. besetzen die Nische | Speed: Launch-Härtung vor Sept.; Privacy-USP kommunizieren |
| Traffic bleibt aus (Head-Keywords besetzt) | Long-Tail-SEO + TikTok + Data-PR; Cross-Promo Vertragsklar |
| Vercel-Hobby-ToS (kommerzielle Nutzung) | Upgrade auf Pro (20 $/Mon.) bei Launch |
| Falsche Befunde → Refunds/Reputation | deterministische Regeln + 14-Tage-Geld-zurück; Eval-Set für Parser |

**Kill-Kriterium (aus Synthese):** < 1 % Free→Paid-Conversion ODER < 50 Verkäufe bis Ende
Februar 2027 (nach vollem Saisonpeak) → einstellen oder als Feature in Vertragsklar mergen.

## 9. Launch-Checkliste (Rest — braucht Enver)

- [ ] **Preis-Entscheid** (Telegram): 9,90 € empfohlen → 1 Zeile in `api/_lib/pricing.ts`
- [ ] **Impressum** füllen (Telegram-Freigabe: Vertragsklar-Daten?) — Live-Seite hat Platzhalter = Abmahnrisiko
- [ ] **Stripe Live-Key**: `vercel env add STRIPE_SECRET_KEY` (aktuell Demo-Modus!)
- [ ] **Vercel Pro** upgraden (ToS) + **Domain** nebenkosten-ninja.de (~10 €/Jahr) + Canonicals/Sitemap umstellen
- [ ] **Gewerbe anmelden** (Kleinunternehmer §19 UStG)
- [ ] Google **Search Console** + Sitemap einreichen
- [ ] RDG-Kurzgutachten Widerspruchs-Feature (vor Skalierung)
- [ ] Reddit-/Foren-Launch-Posts (Woche 1)
