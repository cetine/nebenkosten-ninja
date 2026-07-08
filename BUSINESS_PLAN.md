# Nebenkosten-Ninja — Plan zum Geldverdienen

Stand: 11.06.2026 · Produkt: fertig gebaut & getestet · Preis: 5 € einmalig (Freemium)

> **UPDATE 07/2026:** Aktualisierter, research-basierter Business Case in
> [`docs/business-case-2026-07.md`](docs/business-case-2026-07.md) (8-Agenten-Marktforschung
> in `docs/research/`). Wichtigste Korrekturen: Preis-Empfehlung 9,90 € statt 5 €
> (KI-Wettbewerber Lena/MieterGenie existieren bereits bei 9,90–24,95 €!), Benchmarks auf
> Spiegel 2024, Vercel Hobby verbietet kommerzielle Nutzung (Pro nötig), neue Checks
> HeizkostenV + CO2KostAufG, 5 SEO-Ratgeber-Seiten live. Kanal-Playbook unten gilt weiter.

## 1. Warum das funktioniert

- **Markt**: ~21 Mio. Mieterhaushalte in Deutschland, jeder bekommt jährlich eine
  Nebenkostenabrechnung. Laut Deutschem Mieterbund ist **etwa jede zweite fehlerhaft**,
  typischer strittiger Betrag 100–300 €.
- **Preis-Anker**: Mieterverein-Mitgliedschaft ~90 €/Jahr, Anwalt 150 €+,
  Mineko-Prüfung ~99 €. **5 € sind ein No-Brainer** — der Check kostet weniger als 5 %
  des typischen Einsparpotenzials.
- **Kostenstruktur**: Analyse läuft komplett im Browser → **0 € Grenzkosten pro Check**.
  Stripe-Gebühr ~0,33 € pro Verkauf → **~93 % Marge**. Hosting: Vercel Free/Pro.
- **Privacy als Verkaufsargument**: "Deine Abrechnung verlässt dein Gerät nicht" —
  einzigartig gegenüber Upload-Konkurrenten, und DSGVO-seitig minimal angreifbar.

## 2. Unit Economics

| | |
|---|---|
| Preis | 5,00 € |
| Stripe-Gebühr (1,5 % + 0,25 €) | ~0,33 € |
| Deckungsbeitrag pro Verkauf | **~4,67 €** |
| Variable Kosten pro Free-Check | 0,00 € |
| Fixkosten | Domain ~10 €/Jahr, Vercel 0–20 €/Monat |

Break-even: **~5 Verkäufe/Monat**. Alles darüber ist Gewinn.

## 3. Funnel & Conversion-Hebel (bereits eingebaut)

```
Besucher → Check gestartet (Ziel 25 %) → Ergebnis gesehen → Kauf (Ziel 5–10 %)
```

Eingebaute Conversion-Mechanik:
- **Verlustaversion**: Free-Tier zeigt konkretes "Einsparpotenzial bis zu X €" in Grün —
  der Nutzer sieht sein Geld, aber nicht den Weg dorthin.
- **Teaser**: größter Einzelbefund (Kategorie + €-Betrag) steht direkt auf der Paywall.
- **Blur-Preview**: Die Detailbefunde sind sichtbar-aber-unlesbar → Vollständigkeitsdrang.
- **Frist-Schock**: Der §556-Fristen-Check (Nachforderung unwirksam!) ist oft ein
  3-stelliger Befund — stärkster Kaufauslöser.
- **Risk Reversal**: 14-Tage-Geld-zurück in der FAQ.

A/B-Tests nach Launch (Reihenfolge nach Hebel):
1. Preis 5 € vs. 7,99 € (Verdopplung des DB bei <40 % Conversion-Verlust = Gewinn)
2. Paywall-Copy: "Geld zurückholen" vs. "Alle Befunde freischalten"
3. Score-Schwelle: Ab welchem Score konvertiert es am besten? Messaging anpassen.

## 4. Kanäle (nach Aufwand/Ertrag priorisiert)

### Phase 1 — Launch-Woche (0 €)
1. **Reddit**: r/Finanzen (1,2 M Mitglieder), r/de, r/wohnen — als "Ich habe ein
   kostenloses Tool gebaut"-Post im Show-off-Format. Authentisch, kein Marketing-Sprech.
2. **Foren-Antworten**: gutefrage.net, mietrecht-forum — bestehende Fragen
   "Nebenkostenabrechnung zu hoch?" beantworten, Tool verlinken.
3. **Kleinanzeigen-Communities / Facebook-Gruppen**: "Mieter helfen Mietern"-Gruppen.

### Phase 2 — SEO (der eigentliche Geldhebel, Monat 1–6)
Suchvolumen ist riesig und saisonal stabil (Abrechnungen kommen ganzjährig, Peak Q4–Q1):
- "nebenkostenabrechnung prüfen" (~10k/Monat), "nebenkostenabrechnung zu hoch",
  "betriebskostenabrechnung frist", "verwaltungskosten umlagefähig", "kabelgebühren nebenkosten 2024"
- **20 Landingpages bauen**: eine pro Kostenart ("Sind Hausmeisterkosten von X €/m²
  normal?") mit dem Betriebskostenspiegel als Tabelle + CTA zum Tool. Die Engine-Daten
  existieren schon in `benchmarks.ts` — Content lässt sich daraus generieren.
- Jede Seite beantwortet eine konkrete Frage → Featured-Snippet-Potenzial.

### Phase 3 — Social (Monat 2+)
- **TikTok/Reels/Shorts**: Mietrecht-Content performt enorm. Format: "3 Posten, die dein
  Vermieter dir NICHT berechnen darf" / "Diese Frist macht deine Nachzahlung ungültig".
  CTA: Link in Bio. 2–3 Videos/Woche, Skripte aus den Rule-Texten ableiten.
- **Saisonkampagne Oktober–Januar**: "Abrechnung bekommen? 60-Sekunden-Check."

### Phase 4 — Partnerschaften & B2B (Monat 3+)
- **Affiliates**: Finanz-/Frugalismus-Blogger & YouTuber, 50 % Provision (2,50 €) —
  bei 0 € Grenzkosten problemlos.
- **B2B-Whitelabel**: Hausverwaltungs-Wechselportale, Umzugsplattformen (Movinga etc.),
  Studierendenwerke — Tool als Embed/Whitelabel für X €/Monat.
- **Upsell-Partnerschaft**: Bei Score < 40 einen Mietrechts-Anwalt/Legal-Tech
  (z. B. Lead-Verkauf, 10–30 €/Lead) anbieten — perspektivisch mehr wert als die 5 €.

### Bewusst NICHT (am Anfang)
- **Google Ads**: Bei 4,67 € DB und 5–10 % Conversion müsste der CPC < 0,30 € sein —
  unrealistisch auf diesen Keywords. Erst mit Upsells/höherem Preis wieder prüfen.

## 5. Umsatzprojektion (monatlich, konservativ gerechnet)

| Szenario | Besucher | Checks (25 %) | Käufe (7 %) | Umsatz | Gewinn |
|---|---|---|---|---|---|
| Start (Monat 1–2, Reddit/Foren) | 2.000 | 500 | 35 | 175 € | ~160 € |
| SEO greift (Monat 4–6) | 10.000 | 2.500 | 175 | 875 € | ~815 € |
| Saison-Peak + Social (Monat 7–12) | 40.000 | 10.000 | 700 | 3.500 € | ~3.270 € |
| Mit Preis 7,99 € + Anwalts-Leads | 40.000 | 10.000 | 550 + Leads | ~5.500 € | ~5.100 € |

## 6. Rechtliches (vor Launch erledigen)

- [x] **RDG**: Positionierung als automatisierte Plausibilitätsprüfung, prominente
  Disclaimer ("keine Rechtsberatung") — eingebaut in Footer, FAQ, Hero.
- [x] **DSGVO**: Client-seitige Analyse, keine Speicherung — Datenschutztext eingebaut.
- [ ] **Impressum ausfüllen** (Name/Adresse in `Layout.tsx`) — Pflicht, Abmahnrisiko!
- [ ] **Gewerbe anmelden** (Kleinunternehmer §19 UStG bis 25k € Umsatz: keine USt).
- [x] **Widerruf digitale Inhalte**: Hinweistext (§356 Abs. 5 BGB) ist im Stripe-Checkout eingebaut; zusätzlich gilt die
  14-Tage-Geld-zurück-Politik aus der FAQ einfach leben (kulanter & einfacher).
- [ ] **AGB** (kurz, Template) — empfohlen, nicht zwingend.

## 7. Launch-Checkliste (1 Tag Aufwand)

1. Stripe-Konto → Live-Key → `vercel env add STRIPE_SECRET_KEY`
2. `vercel --prod` + Domain nebenkosten-ninja.de (~10 €/Jahr)
3. Impressum/Datenschutz-Platzhalter ausfüllen
4. Plausible Analytics einbauen (Funnel-Events: check_started, results_viewed,
   paywall_clicked, purchase)
5. Reddit-Post + 5 Foren-Antworten
6. Danach: jede Woche 2 SEO-Seiten + 2 Kurzvideos

## 8. KPIs (wöchentlich anschauen)

- Besucher → Check-Start-Rate (Ziel ≥ 25 %)
- Check → Kauf-Conversion (Ziel ≥ 5 %, gut ≥ 10 %)
- Ø Einsparpotenzial der angezeigten Ergebnisse (Korrelation mit Conversion!)
- Refund-Quote (< 5 % halten)
- SEO: indexierte Seiten, Impressionen (Search Console)
