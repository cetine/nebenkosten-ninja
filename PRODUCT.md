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

Erfolg heißt: Besucher→Check-Start ≥25 %, Check→Kauf ≥5 % (gut ≥10 %), Free→Paid-Planung 3 %; Break-even bei 3–5 Verkäufen/Monat. (Die frühere Refund-Quoten-KPI entfällt mit der Garantie, siehe Capabilities → Zahlung.) Kill-Kriterium (bindend): <1 % Free→Paid-Conversion ODER <50 Verkäufe bis Ende Februar 2027 → einstellen oder als Feature in Vertragsklar mergen.

## Positioning

- **Privatsphäre als Architektur:** Prüfung, PDF-Extraktion und OCR laufen im Browser; die Abrechnung wird nie hochgeladen. Alle relevanten Wettbewerber verlangen einen Upload. **Genau eine Ausnahme** (Entscheid 2026-07-27, dauerhaft): Wenn OCR bei einem Scan keine Positionen zuordnen kann, kann die Nutzer:in freiwillig den erkannten *Text* einmalig an den KI-Dienstleister übertragen lassen — mit vorgeschalteter Einwilligung und manueller Eingabe als gleichwertiger Alternative. Die Positionierung lautet daher „client-seitig by default, ein ausdrücklich eingewilligter Ausnahmepfad" — nicht „nichts verlässt je das Gerät".
- **Deterministisch statt Blackbox:** 10 nachvollziehbare Regeln, jede mit Paragraf-Zitat — zugleich die RDG-Absicherung (Architektur näher am zulässigen Smartlaw-Modell, BGH I ZR 113/20, als KI-Wettbewerber). Ausdrücklich keine Rechtsberatung im Sinne des RDG.
- **Instant und günstig:** <60 Sekunden / 9,90 € in der Lücke zwischen Mineko (49–89 €, ~5 Tage Wartezeit) und kostenlosen bzw. Billig-KI-Angeboten.
- Dokumentierte Wettbewerber: Mineko, Conny, Mietervereine (60–120 €/Jahr), Lena/mein-nebenkostenrechner.de, MieterGenie, Nebenkosten-Assistent, Mieterverein Hamburg KI-Check (docs/research/markt-wettbewerb.md).

## Operating Context

- **Rechtsrahmen der Prüfung:** §556 Abs. 3 BGB (Abrechnungs- und Einwendungsfrist), §2 BetrKV (Umlagefähigkeit), HeizkostenV §7/§12 (50–70 %-Korridor, 15 %-Kürzungsrecht), CO2KostAufG (Stufenmodell), TKG-Novelle (Kabel-TV-Umlageverbot seit 01.07.2024). Benchmarks: DMB-Betriebskostenspiegel 2024 (statisch in src/engine/benchmarks.ts).
- **Betreiber:** Enver Cetin, Einzelunternehmer, Kleinunternehmerregelung §19 UStG, **Gewerbe formal angemeldet (bestätigt 2026-07-27)**; Impressum/Datenschutz/AGB existieren als Footer-Ausklappsektionen in src/components/Layout.tsx; Kontakt kontakt@nebenkosten-ninja.de.
- **Deployment:** Vite/React-19-SPA auf Vercel (**kommerzieller Vercel-Plan aktiv, bestätigt 2026-07-27** — das ToS-Risiko des Hobby-Plans ist erledigt), kanonische URL seit dem Domain-Umzug (b080a5b, live seit 24.07.2026) **https://nebenkosten-ninja.de/**, .vercel.app läuft als Alias mit; virtuelle Routen / → /check („Prüfbogen") → /ergebnis („Prüfbericht") für Back-Button und Funnel-Tracking. Produktions-Deploys sind manuell (`vercel --prod`); ein Push erzeugt nur eine Preview.
- **Messung:** Vercel Web Analytics (cookielos) plus eigener anonymer Funnel-/Fehler-Sink auf Supabase (Postgres, Region eu-central-1/Frankfurt, RLS an, nur service_role, Insert ausschließlich serverseitig über /api/track). Erlaubte Events sind eine feste Allow-Liste (check_started, pdf_uploaded, ocr_used, ocr_failed, ai_fallback_used, results_shown, paywall_shown, promo_used, purchase_completed), Meta-Felder eine Whitelist ohne Personenbezug. Ohne SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY ist das Feature inert.
- **Zahlung:** geteilter Stripe-Account mit dem Schwesterprodukt Vertragsklar; Umsatztrennung via metadata.product='nebenkosten-ninja' (Verify akzeptiert nur dieses Tag). Die 25.000-€-Grenze des §19 UStG gilt über beide Produkte zusammen.
- **Go-to-Market:** 21 statische Ratgeber-Artikel live (public/ratgeber/), llms.txt + robots.txt mit explizitem Allow für AI-Crawler (GEO-Strategie), Sitemap, JSON-LD (Organization, WebApplication, FAQPage). Geplant: Reddit-/Foren-Launch, TikTok/Reels ab September, Data-PR in Q4; explizit kein Google Ads vor Preiserhöhung + Upsells. Launch-Härtung vor September 2026, damit SEO zum Q4-Peak greift.

## Capabilities and Constraints

- **Regel-Engine (10 deterministische Regeln, client-seitig):** €/m²-Benchmark je Position, Summenprüfung, Abrechnungszeitraum >12 Monate, nicht umlagefähige Posten (§2 BetrKV), fehlende Kategorien, „Sonstige" nur mit Vertragsvereinbarung, 12-Monats-Frist (§556 Abs. 3 BGB), Kabel-TV-Verbot, HeizkostenV-Verteilung, CO₂-Kostenaufteilung. Score: 100 − 15 je Auffälligkeit − 7 je Hinweis, Minimum 5.
- **Dokument-Eingang, dreistufig und geräte-lokal:** (1) pdfjs-dist + Regex/Keyword-Parser für Text-PDFs (15 BetrKV-Kategorien, m², Zeitraum, Nachzahlung); (2) On-Device-OCR für Scans/Fotos via Tesseract.js — nur die Engine und das deutsche Sprachmodell werden geladen, das Dokument bleibt im Browser; (3) **Gratis-KI-Fallback** (/api/ocr-extract), wenn dem OCR-Text keine Positionen zuzuordnen sind: überträgt einmalig den erkannten Text an den KI-Dienstleister, nach ausdrücklicher Einwilligung (`de.pdf.ocrAiConsent`, benennt OpenAI/USA) und mit manueller Eingabe als Alternative. Damit ist die frühere Kernschwäche „scheitert an Scans" adressiert; die manuelle Eingabe bleibt immer der garantierte Pfad.
- **Freemium-Gate, pro Dokument und server-verifiziert:** Blur-Paywall in ResultsDashboard. Ein Kauf schaltet **genau eine Abrechnung** frei: src/payment/reportKey.ts bildet einen deterministischen Fingerprint (cyrb53 über sortierte Positionen + Eckdaten), der Fingerprint wandert in die Stripe-Session-Metadata, und `confirmUnlock` gibt den Report nur frei, wenn Stripe eine bezahlte Session mit **genau diesem** reportKey bestätigt. localStorage hält nur den Anspruch (Map reportKey → sessionId), ist also kein Vertrauensanker mehr: gefälschte Einträge und für eine andere Abrechnung bezahlte Sessions bestehen die Serverprüfung nicht. Konsequenz für die Nutzer:in: erneute Analyse derselben Abrechnung bleibt frei, eine neue Abrechnung kostet erneut; Gerätewechsel = kein Zugriff (bewusster Trade-off ohne Accounts). Formular-Snapshot überlebt den Stripe-Redirect via sessionStorage.
- **Zahlung:** Stripe-Einmal-Checkout, live seit 08.07.2026; **ein echter Live-Kauf ist durchgelaufen und hat den Report freigeschaltet (bestätigt 2026-07-27)**. Der am 08.07.2026 im Klartext geleakte sk_live-Key wurde rotiert (bestätigt 2026-07-27). Preis als Single Source of Truth in api/_lib/pricing.ts (PRICE_EUR_CENTS = 990). Gutschein-Feld server-seitig: Codes werden gegen aktive Stripe-Promotion-Codes geprüft und als `discounts` gesetzt (nie via allow_promotion_codes — 100 %-Codes brechen dort im Live-Modus). Aktive Launch-Aktion **SOMMER20, 20 % (7,92 €), gültig bis einschließlich 31.08.2026** (Europe/Berlin), on-site beworben über eine ausblendbare, scroll-getriggerte Popup-Karte; der Stripe-Coupon ist die Wahrheit für den tatsächlichen Abbuchungsbetrag, pricing.ts nur für Anzeige/Vorschau. Ohne STRIPE_SECRET_KEY läuft die API lokal im Demo-Kauf-Modus. Checkout zeigt Händlername „Vertragsklar" (Account-Brand, per Session nicht änderbar) und enthält den §356-Abs.-5-BGB-Hinweis.
- **Rückerstattung: keine** (Entscheid 2026-07-27). Die 14-Tage-Geld-zurück-Garantie wurde ersatzlos gestrichen (42ddc26); das Produkt ist ein digitales Gut mit sofortiger Bereitstellung und Widerrufsverzicht nach §356 Abs. 5 BGB. Künftige Copy darf **kein** Rückgabe-, Garantie- oder Zufriedenheitsversprechen behaupten.
- **Optionale KI-Schicht (Paid, Einwilligung pro Lauf):** /api/ai-extract (Re-Extraktion der Positionen) und /api/ai-report (Erklärtexte + maßgeschneiderter Widerspruchsbrief), beide nur gegen eine von Stripe bestätigte bezahlte Session. Die Regel-Engine bleibt die einzige Quelle rechtlicher Einordnung — das LLM darf keine neuen Befunde, Paragrafen, Fristen oder Erfolgsprognosen erzeugen; deterministische Guards in api/_lib/reportGuards.ts erzwingen das (Erfindungen werden entfernt statt durchgereicht). Zwei Provider-Pfade: Anthropic (Default claude-haiku-4-5) oder ein OpenAI-kompatibler Endpunkt (Default OpenRouter mit freien Modellen und Fallback-Kette bei 404/429). Das Produkt funktioniert vollständig ohne AI-Key — dann entfallen KI-Report und KI-Fallback, nicht der Check.
- **Keine Nutzerkonten, keine Speicherung von Abrechnungsinhalten.** Die einzige Datenbank ist der anonyme Analytik-/Fehler-Sink (siehe Operating Context → Messung); sie enthält per Whitelist weder Abrechnungsinhalte noch Beträge, Namen oder Adressen. RDG-Grenze: keine Einzelfall-Rechtsberatung; der Widerspruchsbrief ist bewusst Mustervorlage, Versand durch die Nutzer:in.
- **Bindende Terminologie:** Ninja-Score, Schnell-Check, Komplett-Report, Widerspruchsbrief, Befunde/Auffälligkeiten/Hinweise, strittige Gesamtsumme, Prüfbogen, Prüfbericht, Einwendungsfrist, Belegeinsicht.

**Erledigt seit dem letzten Stand (2026-07-27 vom Product Owner bestätigt):** sk_live rotiert · kommerzieller Vercel-Plan aktiv · Gewerbe angemeldet · echter Live-Kauf getestet · Domain nebenkosten-ninja.de live und kanonisch.

**Offene Entscheidungen (Stand 2026-07-27, nicht erfinden — nachfragen):**

- ⚠️ **Missbrauchsschutz:** /api/ocr-extract ist bewusst ohne bezahlte Session erreichbar und ruft ein kostenpflichtiges Modell. Geschützt bisher nur durch Same-Origin-Prüfung und ein hartes Zeichenlimit (60.000). Echtes Rate-Limiting (Vercel WAF oder KV-Zähler) ist vor breiter öffentlicher Bewerbung Pflicht — im Code als offener Punkt vermerkt.
- ⚠️ **Datenschutz-Verträge:** AVV/DPA mit Supabase ist noch nicht geschlossen, obwohl der Datenschutz-Passus ihn bereits behauptet (tasks/todo.md). Ebenso zu prüfen: der Auftragsverarbeitungs-/Transferrahmen für den KI-Dienstleister (OpenAI, USA) im Gratis-Fallback.
- ⚠️ **Copy widerspricht dem Ausnahmepfad (beim Init-Lauf 2026-07-27 gefunden, nicht geändert — Entscheidung offen):** Die Datenschutzerklärung (Layout.tsx) beschreibt beide KI-Pfade korrekt inkl. des Gratis-Fallbacks. Zwei Stellen tun das nicht: **(a) AGB §6** behauptet absolut „Die Analyse Ihrer Abrechnung findet ausschließlich lokal in Ihrem Browser statt; wir speichern oder übertragen Ihre Abrechnungsdaten nicht." **(b) Die FAQ** (src/i18n/de.ts `faq` + die gespiegelte JSON-LD-FAQ in index.html) nennt als einzigen Übertragungsfall die KI-Analyse *im Komplett-Report* und lässt den kostenlosen OCR-Fallback aus. Beides ist Rechts- bzw. Faktentext und wird nicht ohne Freigabe umformuliert.
- ⚠️ **Benannter KI-Auftragsverarbeiter vs. konfigurierter Provider:** Die Datenschutzerklärung nennt ausschließlich OpenAI, L.L.C. (USA). Der Code wählt per `AI_PROVIDER` zwischen Anthropic (Default, claude-haiku-4-5) und einem OpenAI-kompatiblen Endpunkt (Default OpenRouter). Welcher Anbieter in Produktion tatsächlich läuft, ist im Repo nicht ablesbar — muss geklärt und mit dem Datenschutztext in Deckung gebracht werden.
- Keine Ist-Zahlen zu Traffic oder Verkäufen dokumentiert (der eine Live-Kauf war ein Eigentest, keine Marktevidenz).
- RDG-Kurzgutachten für das Widerspruchs-Feature: Pflicht vor Skalierung >1.000 Verkäufe, Status offen.
- Preisstrategie nach dem 31.08.2026: was gilt, wenn SOMMER20 ausläuft — zurück auf 9,90 €, Verlängerung oder die im Go-to-Market erwähnte Preiserhöhung? Undecided.
- Stripe: Statement-Descriptor zeigt noch „VERTRAGSKLAR ANALYSE" (Prefix + STRIPE_STATEMENT_SUFFIX offen); PayPal bewusst geskippt, Aktivierung empfohlen.
- Impressum/Datenschutz/AGB als eigene erreichbare URLs statt nur Footer-Ausklapp?
- Schreibweise „Nebenkosten Ninja" (Meta/Schema) vs. „Nebenkosten-Ninja" (UI-Wortmarke); interner Paketname „nebencheck" ist Alt-Name.
- Eval-Set aus 50 echten Abrechnungen (≥90 % Feldgenauigkeit) für die KI-Extraktion: existiert noch nicht.
- Werblich zulässige Fehlerquoten-Aussage: DMB ~50 % vs. Mineko 93 % — rechtlich ungeklärt; App-Copy nutzt konservativ die DMB-Zahl.
- DPMA-Markenrecherche ungeprüft.

## Brand Commitments

- **Anrede: durchgängig Du-Form** — am 2026-07-22 vom Product Owner entschieden und am selben Tag umgesetzt (src/i18n/de.ts, index.html-FAQ/noscript, CostForm). Bewusste Ausnahmen in Sie-Form: Rechtstexte (Impressum/Datenschutz/AGB in Layout.tsx) und der Widerspruchsbrief selbst (formeller Brief an den Vermieter).
- **Ehrliche Zahlen:** Jede beworbene Statistik trägt eine externe Quelle; keine erfundenen Metriken, Testimonials oder Nutzerzahlen (Regel aus design.md, produktweit bindend).
- **Kaufversprechen in Copy:** „Einmalig. Kein Abo, keine Registrierung"; RDG-Disclaimer mit Verweis auf Mieterverein/Anwältin. **Kein Rückgabe- oder Garantieversprechen** — die 14-Tage-Geld-zurück-Garantie ist seit 2026-07-27 ersatzlos gestrichen und darf nicht wieder in Copy auftauchen, solange die Policy gilt.
- Produktname öffentlich „Nebenkosten Ninja" / UI-Wortmarke „Nebenkosten-Ninja" (Schreibweise ungeklärt, siehe offene Entscheidungen).
- Visuelle Identität ist separat und verbindlich in design.md dokumentiert („Prüfbericht"-System) — nicht Teil dieses Dokuments.

## Evidence on Hand

- **Extern belegt (Quellen in docs/research/):** DMB-Betriebskostenspiegel 2024 (Ø 2,67 €/m²/Monat, „zweite Miete" bis 3,68 €), DMB ~jede zweite Abrechnung fehlerhaft, Mineko-Auswertung 93 % bei ~80.000 Abrechnungen (selektionsverzerrt), Ø-Überzahlung 317–565 €, Preisanker Mieterverein 62–99 €/Jahr und Anwaltsprüfung ab 200 €.
- **Eigene Evidenz: keine vermarktbare.** Keine Testimonials, keine Fallstudien, keine Ist-Verkaufs- oder Traffic-Zahlen im Repo. Der eine bestätigte Live-Kauf (2026-07-27) ist ein technischer Eigentest, keine Marktevidenz und kein Referenzkunde. Data-PR erst ab ~200 anonymisierten Checks geplant. Künftige Arbeit darf nichts davon erfinden.
- **Assets:** public/og.png (1200×630), Inline-SVG-Favicon in index.html, public/llms.txt, public/robots.txt, public/sitemap.xml, 21 Ratgeber-HTML unter public/ratgeber/, PDF-Fixtures inkl. echter Scans unter e2e/fixtures/.
- **Qualitätssicherung:** 189 Unit-/Integrationstests in 24 Dateien (vitest, Suite grün am 2026-07-27) plus ein standardmäßig übersprungenes Opt-in-Eval gegen ein echtes Modell (5 Tests, `npm run eval:ai-report`). E2E über Playwright-Python-Skripte in e2e/ (Freemium-Flow mit echter PDF-Extraktion und Demo-Checkout-Roundtrip, OCR-Pfad auf echten Scans, Promo-Code, Stripe-Checkout). SEO-Wächter `npm run seo:verify` friert Titel/Überschriften/Slugs der Ratgeber ein. Verify-Ritual: `npm test`, `npm run lint`, `npm run build`.

## Product Principles

1. **Privatsphäre ist Architektur, nicht Feature.** Der Kern-Check läuft im Browser. Jeder Pfad, der Daten das Gerät verlassen lässt, braucht drei Dinge zusammen: vorgeschaltete Einwilligung, benannten Empfänger und eine gleichwertige Alternative ohne Datenabfluss. Und die beworbene Aussage muss diesen Pfad einschließen — lieber „by default client-seitig, eine benannte Ausnahme" als ein Absolutversprechen, das ein Feature widerlegt.
2. **Deterministisch urteilen, generativ nur erklären.** Rechtliche Einordnung kommt ausschließlich aus der Regel-Engine mit Paragraf-Zitat; LLMs dürfen extrahieren und formulieren, nie bewerten.
3. **Keine erfundenen Zahlen.** Beworbene Statistiken tragen externe Quellen; eigene Erfolgszahlen werden erst gezeigt, wenn sie existieren.
4. **Wert vor Bezahlung, Kauf ohne Reibung.** Kostenlos und ohne Registrierung bis zum Score; einmaliger Kauf statt Abo; die Paywall sagt ehrlich, was sie verbirgt. Da es keine Erstattung gibt, trägt der kostenlose Teil die Beweislast: Wer kauft, muss vorher gesehen haben, was er bekommt — und dass ein Kauf genau eine Abrechnung freischaltet.
5. **Saisongeschäft mit harten Schwellen.** KPIs und Kill-Kriterium (Ende Februar 2027) sind bindend; Launch-Härtung vor September 2026.
