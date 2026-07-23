# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Deutsche Mieter:innen, die eine Betriebskostenabrechnung erhalten haben (meist mit Nachzahlungsforderung) und in Minuten wissen wollen, ob sie zu viel zahlen. Laien ohne juristisches Vorwissen, geringe Toleranz für Registrierung und Dokument-Uploads.

Marktrahmen (extern belegt, docs/research/markt-wettbewerb.md): 21+ Mio. Mieterhaushalte (52,8 % der Bevölkerung mietet, Destatis/DMB), ~20 Mio. Abrechnungen/Jahr; laut Deutschem Mieterbund ist rund jede zweite Abrechnung fehlerhaft (2025: 53 %).

Saisonalität: Abrechnungen kommen geballt Q4–Q2 (12-Monats-Abrechnungsfrist nach Kalenderjahr-Ende); die 12-Monats-Einwendungsfrist hält die Nachfrage ganzjährig.

## Product Purpose

Freemium-Web-Check deutscher Nebenkostenabrechnungen:

- **Schnell-Check (kostenlos, <60 s, ohne Registrierung):** Ninja-Score (0–100), Anzahl der Auffälligkeiten, strittige Gesamtsumme, größter Einzelbefund im Detail.
- **Komplett-Report (9,90 € einmalig — Enver-Entscheid 08.07.2026, final bestätigt 22.07.2026):** alle Befunde mit Rechtsgrundlage und strittigem Betrag pro Position, fertiger Widerspruchsbrief (§556 Abs. 3 BGB, §259 BGB) als Mustervorlage mit [Platzhaltern], Belegeinsicht-Anleitung, optionale KI-Analyse.

Erfolg heißt: Besucher→Check-Start ≥25 %, Check→Kauf ≥5 % (gut ≥10 %), Free→Paid-Planung 3 %, Refund-Quote <5 %; Break-even bei 3–5 Verkäufen/Monat. Kill-Kriterium (bindend): <1 % Free→Paid-Conversion ODER <50 Verkäufe bis Ende Februar 2027 → einstellen oder als Feature in Vertragsklar mergen.

## Positioning

- **Privatsphäre als Architektur:** Die Analyse läuft vollständig client-seitig; die Abrechnung verlässt den Browser nicht. Alle relevanten Wettbewerber verlangen einen Upload.
- **Deterministisch statt Blackbox:** 10 nachvollziehbare Regeln, jede mit Paragraf-Zitat — zugleich die RDG-Absicherung (Architektur näher am zulässigen Smartlaw-Modell, BGH I ZR 113/20, als KI-Wettbewerber). Ausdrücklich keine Rechtsberatung im Sinne des RDG.
- **Instant und günstig:** <60 Sekunden / 9,90 € in der Lücke zwischen Mineko (49–89 €, ~5 Tage Wartezeit) und kostenlosen bzw. Billig-KI-Angeboten.
- Dokumentierte Wettbewerber: Mineko, Conny, Mietervereine (60–120 €/Jahr), Lena/mein-nebenkostenrechner.de, MieterGenie, Nebenkosten-Assistent, Mieterverein Hamburg KI-Check (docs/research/markt-wettbewerb.md).

## Operating Context

- **Rechtsrahmen der Prüfung:** §556 Abs. 3 BGB (Abrechnungs- und Einwendungsfrist), §2 BetrKV (Umlagefähigkeit), HeizkostenV §7/§12 (50–70 %-Korridor, 15 %-Kürzungsrecht), CO2KostAufG (Stufenmodell), TKG-Novelle (Kabel-TV-Umlageverbot seit 01.07.2024). Benchmarks: DMB-Betriebskostenspiegel 2024 (statisch in src/engine/benchmarks.ts).
- **Betreiber:** Enver Cetin, Einzelunternehmer, Kleinunternehmerregelung §19 UStG; Impressum/Datenschutz/AGB existieren als Footer-Ausklappsektionen in src/components/Layout.tsx; Kontakt kontakt@nebenkosten-ninja.de.
- **Deployment:** Vite/React-19-SPA auf Vercel, kanonische URL https://nebenkosten-ninja.vercel.app/; virtuelle Routen / → /check („Prüfbogen") → /ergebnis („Prüfbericht") für Back-Button und Funnel-Tracking; Vercel Web Analytics (cookielos).
- **Zahlung:** geteilter Stripe-Account mit dem Schwesterprodukt Vertragsklar; Umsatztrennung via metadata.product='nebenkosten-ninja' (Verify akzeptiert nur dieses Tag). Die 25.000-€-Grenze des §19 UStG gilt über beide Produkte zusammen.
- **Go-to-Market:** 21 statische Ratgeber-Artikel live (public/ratgeber/), llms.txt + robots.txt mit explizitem Allow für AI-Crawler (GEO-Strategie), Sitemap, JSON-LD (Organization, WebApplication, FAQPage). Geplant: Reddit-/Foren-Launch, TikTok/Reels ab September, Data-PR in Q4; explizit kein Google Ads vor Preiserhöhung + Upsells. Launch-Härtung vor September 2026, damit SEO zum Q4-Peak greift.

## Capabilities and Constraints

- **Regel-Engine (10 deterministische Regeln, client-seitig):** €/m²-Benchmark je Position, Summenprüfung, Abrechnungszeitraum >12 Monate, nicht umlagefähige Posten (§2 BetrKV), fehlende Kategorien, „Sonstige" nur mit Vertragsvereinbarung, 12-Monats-Frist (§556 Abs. 3 BGB), Kabel-TV-Verbot, HeizkostenV-Verteilung, CO₂-Kostenaufteilung. Score: 100 − 15 je Auffälligkeit − 7 je Hinweis, Minimum 5.
- **PDF-Extraktion client-seitig:** pdfjs-dist + Regex/Keyword-Parser (15 BetrKV-Kategorien, m², Zeitraum, Nachzahlung). Bekannte Schwäche: scheitert an Scans/Fotos — der häufigste Realfall.
- **Freemium-Gate:** Blur-Paywall in ResultsDashboard; Freischaltung geräte-lokal in localStorage (bewusster MVP-Trade-off: Gerätewechsel = kein Zugriff); Formular-Snapshot überlebt den Stripe-Redirect via sessionStorage.
- **Zahlung:** Stripe-Einmal-Checkout, **live geschaltet am 08.07.2026** (sk_live in Vercel Production, Smoke-Test demo:false); Preis als Single Source of Truth in api/_lib/pricing.ts (PRICE_EUR_CENTS = 990); Gutschein-Feld server-seitig (aktiver 100 %-Code „NINJA" — 100 %-Codes nie via allow_promotion_codes, live kaputt); ohne STRIPE_SECRET_KEY läuft die API lokal im Demo-Kauf-Modus. Checkout zeigt Händlername „Vertragsklar" (Account-Brand, per Session nicht änderbar) und enthält §356-Abs.-5-BGB-Hinweis; 14-Tage-Geld-zurück-Garantie.
- **Optionale KI-Schicht (nur Paid, Einwilligung pro Lauf):** /api/ai-extract (Re-Extraktion der Positionen) und /api/ai-report (Erklärtexte + maßgeschneiderter Widerspruchsbrief). Die Regel-Engine bleibt die einzige Quelle rechtlicher Einordnung — das LLM darf keine neuen Befunde, Paragrafen oder Erfolgsprognosen erzeugen. Default-Modell claude-haiku-4-5; das Produkt funktioniert vollständig ohne ANTHROPIC_API_KEY.
- **Keine Datenbank, keine Accounts.** RDG-Grenze: keine Einzelfall-Rechtsberatung; der Widerspruchsbrief ist bewusst Mustervorlage, Versand durch die Nutzer:in.
- **Bindende Terminologie:** Ninja-Score, Schnell-Check, Komplett-Report, Widerspruchsbrief, Befunde/Auffälligkeiten/Hinweise, strittige Gesamtsumme, Prüfbogen, Prüfbericht, Einwendungsfrist, Belegeinsicht.

**Offene Entscheidungen (Stand 2026-07-22, nicht erfinden — nachfragen):**

- ⚠️ **Sicherheit:** Der sk_live-Key wurde am 08.07.2026 im Klartext im Chat gepostet — Rotation (plus Restricted Key nur für Checkout Sessions:Write) war Pflicht; Status unbestätigt.
- Domain nebenkosten-ninja.de + Postfach: kontakt@nebenkosten-ninja.de steht bereits im Impressum, Domain/Postfach existierten Stand 08.07.2026 noch nicht.
- Vercel-Pro-Upgrade: Hobby-Plan verbietet kommerzielle Nutzung — seit der Live-Schaltung akutes ToS-Risiko.
- Gewerbeanmeldung formal (das Impressum unterstellt §19 UStG bereits).
- Kein echter Live-Kauf getestet (nur Session-Erstellung verifiziert); keine Ist-Zahlen zu Traffic/Verkäufen dokumentiert.
- RDG-Kurzgutachten für das Widerspruchs-Feature: Pflicht vor Skalierung >1.000 Verkäufe, Status offen.
- Stripe: Statement-Descriptor zeigt noch „VERTRAGSKLAR ANALYSE" (Prefix + STRIPE_STATEMENT_SUFFIX offen); PayPal bewusst geskippt, Aktivierung empfohlen.
- Impressum/Datenschutz/AGB als eigene erreichbare URLs statt nur Footer-Ausklapp?
- Schreibweise „Nebenkosten Ninja" (Meta/Schema) vs. „Nebenkosten-Ninja" (UI-Wortmarke); interner Paketname „nebencheck" ist Alt-Name.
- Eval-Set aus 50 echten Abrechnungen (≥90 % Feldgenauigkeit) für die KI-Extraktion: existiert noch nicht.
- Werblich zulässige Fehlerquoten-Aussage: DMB ~50 % vs. Mineko 93 % — rechtlich ungeklärt; App-Copy nutzt konservativ die DMB-Zahl.
- DPMA-Markenrecherche ungeprüft.

## Brand Commitments

- **Anrede: durchgängig Du-Form** — am 2026-07-22 vom Product Owner entschieden und am selben Tag umgesetzt (src/i18n/de.ts, index.html-FAQ/noscript, CostForm). Bewusste Ausnahmen in Sie-Form: Rechtstexte (Impressum/Datenschutz/AGB in Layout.tsx) und der Widerspruchsbrief selbst (formeller Brief an den Vermieter).
- **Ehrliche Zahlen:** Jede beworbene Statistik trägt eine externe Quelle; keine erfundenen Metriken, Testimonials oder Nutzerzahlen (Regel aus design.md, produktweit bindend).
- **Kaufversprechen in Copy:** „Einmalig. Kein Abo, keine Registrierung"; 14-Tage-Geld-zurück-Garantie „ohne Diskussion"; RDG-Disclaimer mit Verweis auf Mieterverein/Anwältin.
- Produktname öffentlich „Nebenkosten Ninja" / UI-Wortmarke „Nebenkosten-Ninja" (Schreibweise ungeklärt, siehe offene Entscheidungen).
- Visuelle Identität ist separat und verbindlich in design.md dokumentiert („Prüfbericht"-System) — nicht Teil dieses Dokuments.

## Evidence on Hand

- **Extern belegt (Quellen in docs/research/):** DMB-Betriebskostenspiegel 2024 (Ø 2,67 €/m²/Monat, „zweite Miete" bis 3,68 €), DMB ~jede zweite Abrechnung fehlerhaft, Mineko-Auswertung 93 % bei ~80.000 Abrechnungen (selektionsverzerrt), Ø-Überzahlung 317–565 €, Preisanker Mieterverein 62–99 €/Jahr und Anwaltsprüfung ab 200 €.
- **Eigene Evidenz: keine.** Keine Testimonials, keine Fallstudien, keine Ist-Verkaufs- oder Traffic-Zahlen im Repo. Data-PR erst ab ~200 anonymisierten Checks geplant. Künftige Arbeit darf nichts davon erfinden.
- **Assets:** public/og.png (1200×630), Inline-SVG-Favicon in index.html, public/llms.txt, public/robots.txt, public/sitemap.xml, 21 Ratgeber-HTML unter public/ratgeber/.
- **Qualitätssicherung:** 95 Unit-Tests in 17 Dateien (vitest, Suite grün am 22.07.2026), Playwright-E2E inkl. echter PDF-Extraktion und Demo-Checkout-Roundtrip; Verify-Ritual: `npm test`, `npm run lint`, `npm run build`.

## Product Principles

1. **Privatsphäre ist Architektur, nicht Feature.** Der Kern-Check läuft im Browser; jedes Feature, das Daten das Gerät verlassen lässt, braucht explizite Einwilligung und einen klaren Mehrwert.
2. **Deterministisch urteilen, generativ nur erklären.** Rechtliche Einordnung kommt ausschließlich aus der Regel-Engine mit Paragraf-Zitat; LLMs dürfen extrahieren und formulieren, nie bewerten.
3. **Keine erfundenen Zahlen.** Beworbene Statistiken tragen externe Quellen; eigene Erfolgszahlen werden erst gezeigt, wenn sie existieren.
4. **Wert vor Bezahlung, Kauf ohne Reibung.** Kostenlos und ohne Registrierung bis zum Score; einmaliger Kauf statt Abo; die Paywall sagt ehrlich, was sie verbirgt.
5. **Saisongeschäft mit harten Schwellen.** KPIs und Kill-Kriterium (Ende Februar 2027) sind bindend; Launch-Härtung vor September 2026.
