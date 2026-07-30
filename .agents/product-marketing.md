# Product Marketing Context

**Document version:** v1
**Last updated:** 2026-07-28

> Auto-Entwurf aus PRODUCT.md, BUSINESS_PLAN.md, docs/business-case-2026-07.md, docs/research/*
> und den verifizierten Ist-Zahlen (Supabase, Stripe, Vercel, SERP-Stichproben) vom 28.07.2026.
> **Noch nicht vom Product Owner freigegeben.** Abschnitte mit ⚠️ brauchen eine Entscheidung
> oder echte Daten, bevor sie in Copy einfließen.

## Product Overview

**One-liner:** Prüf deine Nebenkostenabrechnung in 60 Sekunden — kostenlos, ohne Registrierung, direkt im Browser.

**What it does:** Nebenkosten Ninja liest eine deutsche Betriebskosten-/Nebenkostenabrechnung (PDF, Foto, Excel oder manuelle Eingabe) und prüft sie gegen 10 feste, nachvollziehbare Rechtsregeln — Fristen nach §556 Abs. 3 BGB, Umlagefähigkeit nach §2 BetrKV, HeizkostenV §7/§12, CO2KostAufG, das Kabel-TV-Umlageverbot der TKG-Novelle und die €/m²-Vergleichswerte des DMB-Betriebskostenspiegels 2024. Ergebnis ist ein Ninja-Score (0–100), die Zahl der Auffälligkeiten und die strittige Gesamtsumme. Der kostenpflichtige Komplett-Report zeigt jeden Befund mit Rechtsgrundlage und strittigem Betrag und liefert einen fertigen Widerspruchsbrief als Mustervorlage.

**Product category:** Online-Prüfdienst für Nebenkostenabrechnungen / Legal-Tech-Selfservice für Mieter. Die Zielgruppe sucht nach „Nebenkostenabrechnung prüfen" oder „Nebenkostenabrechnung zu hoch" — nicht nach „Legal Tech".

**Product type:** Web-App (Vite/React-SPA auf Vercel), Freemium, kein Account, keine Datenbank für Abrechnungsinhalte.

**Business model:** Freemium mit Einmalkauf. Schnell-Check gratis und unbegrenzt; **Komplett-Report 9,90 € einmalig, schaltet genau eine Abrechnung frei**. Kein Abo. Keine Rückerstattung (digitales Gut, Widerrufsverzicht nach §356 Abs. 5 BGB). Launch-Aktion SOMMER20 = 20 % (7,92 €) bis 31.08.2026. Deckungsbeitrag ~9,50 €/Verkauf bei 0 € Grenzkosten des Checks.

## Target Audience

**Target customers (B2C):** Deutsche Mieter:innen, die gerade eine Betriebskostenabrechnung im Briefkasten hatten — überwiegend mit Nachzahlungsforderung. Juristische Laien, geringe Toleranz für Registrierung, Skepsis gegenüber Dokument-Uploads. Über 21 Mio. Mieterhaushalte, ~20 Mio. Abrechnungen/Jahr.

**Auslösendes Ereignis (entscheidend fürs Targeting):** Der Brief. Der Kauf ist ein Impulskauf im Moment des Ärgers — nicht das Ergebnis einer Recherchephase. Wer drei Wochen später wiederkommt, ist meist verloren.

**Primary use case:** „Ich soll 480 € nachzahlen. Ist das rechtens?"

**Jobs to be done:**
- Mir schnell Gewissheit verschaffen, ob die Forderung plausibel ist — bevor ich zahle.
- Mir Argumente besorgen, mit denen ich dem Vermieter widersprechen kann, ohne einen Anwalt zu bezahlen.
- Das Gefühl loswerden, übervorteilt zu werden, ohne es beweisen zu können.

**Segmente mit unterschiedlicher Dringlichkeit:**
| Segment | Auslöser | Zahlungsbereitschaft |
|---|---|---|
| Nachzahlung 3-stellig+ | Schock, Frist läuft | hoch — bestes Segment |
| Nachzahlung klein / Guthaben | Neugier, Prinzip | niedrig |
| Fristfall (Abrechnung kam zu spät) | „Muss ich gar nicht zahlen?" | sehr hoch — stärkster Hook |
| Serien-Prüfer (WG, Vermieter-Wechsel, Eltern für Kind) | Kontrolle | mittel, aber Mehrfachkauf-Problem (1 Kauf = 1 Abrechnung) |

## Personas

B2C — Einzelentscheider, kein Buying Committee. Keine Persona-Matrix nötig.

## Problems & Pain Points

**Core problem:** Die Abrechnung ist bewusst oder unbewusst unverständlich. Der Mieter kann nicht beurteilen, ob 2.400 € Heizkosten für 68 m² normal sind — und hat keine billige Möglichkeit, das herauszufinden, bevor die Zahlungsfrist läuft.

**Why alternatives fall short:**
- **Mieterverein (60–120 €/Jahr, 2 Jahre Bindung):** teuer für einen einzelnen Fall, Terminvorlauf von Wochen, oft aufnahmesperren-behaftet, wenn der Streit schon läuft.
- **Anwalt (ab ~150–200 €):** kostet mehr als der Streitwert häufig hergibt.
- **Mineko (49–89 €, ~5 Tage):** teuer und langsam; Stiftung Warentest kritisierte das Angebot als teuer.
- **Kostenlose Checklisten/PDFs:** verlangen, dass der Laie selbst rechnet und die Rechtslage kennt.
- **KI-Wettbewerber (Lena, MieterGenie, Nebenkosten-Assistent):** verlangen alle einen Upload der Abrechnung auf fremde Server und liefern Blackbox-Ergebnisse ohne Paragrafen.

**What it costs them:** Laut Deutschem Mieterbund ist rund jede zweite Abrechnung fehlerhaft (2025: 53 %). Mineko nennt bei ~80.000 selbst eingereichten Abrechnungen 93 % Fehlerquote und eine Ø-Überzahlung von 317–565 € — diese Zahl ist selektionsverzerrt und **werblich riskant** (siehe „Words to avoid").

**Emotional tension:** Ohnmacht. Man ahnt, dass etwas nicht stimmt, aber der Vermieter sitzt am längeren Hebel, die Frist läuft, und jede Klärung kostet Geld oder Nerven. Dazu die Angst, sich mit dem Vermieter zu verkrachen, bei dem man wohnt.

## Competitive Landscape

*(Stand 28.07.2026, extern verifiziert — ersetzt die ältere Tabelle in docs/business-case-2026-07.md)*

**Direct (gleiche Lösung, gleiches Problem):**
- **mein-nebenkostenrechner.de („Lena")** — der gefährlichste Wettbewerber, weil strukturgleich: ebenfalls Einzelunternehmer (Marcel Schlüter IT-Services, Berlin), gleicher Einstiegspreis. Fährt aber eine **dreistufige Preistreppe: 0 € / 9,90 € Vollbericht / 19,90 € Komplett-Paket mit Widerspruchsbrief** — verkauft den Brief also als eigene Stufe, während Ninja ihn in die 9,90 € bündelt. Schaltet **null Anzeigen** und rankt trotzdem im Long-Tail auf Platz 1. **Angreifbar bei:** speichert Uploads auf Servern (Vorschau 14 Tage, bezahlt 90 Tage) und schickt den Text an Anthropic Claude — Ninjas client-seitiger Default ist der einzige belegbare technische Unterschied.
- **Nebenkosten-Assistent** (9,99 €, Thomas Irmscher, Aichach) — bewirbt bezahlt nur sein *Vermieter*-Produkt, nicht den Mieter-Check.
- **MieterGenie** (24,95 €) — betrieben von einer **Global Life Invest LLC, Wyoming/USA**, ohne deutschen Rechtsträger. Vertrauens-Angriffspunkt.
- **Mineko** (49–89 €, Marktführer) — bewirbt inzwischen selbst einen **kostenlosen KI-Sofortcheck** und nennt >159.000 Kunden, 1.280 Trustpilot-Bewertungen und Presselogos. ⚠️ **Damit ist Ninjas Gratis-Check gegenüber dem Marktführer nicht mehr differenziert** — die Differenzierung muss über Architektur (client-seitig) und Nachvollziehbarkeit (Paragrafen) laufen, nicht über „kostenlos".

**Secondary (andere Lösung, gleiches Problem):**
- **Mieterverein / Deutscher Mieterbund** — Beratung statt Prüfung; hohes Vertrauen. DMB (mit co2online) und Mieterverein Hamburg bieten selbst **kostenlose** Checks → gefährlichster Preisanker.
- **Rechtsschutzversicherer** (ARAG, DEVK, R+V, Allianz, HUK u. a.) — kaufen die Prüfung seit Jahren bei **Mineko** ein. Als Partnerkanal faktisch besetzt.

**Ausgeschieden:**
- **Conny** — bietet **keine Nebenkostenprüfung mehr an**: `conny.de/nebenkosten` liefert einen Soft-404 (HTTP 200, Inhalt „404 Oops! Seite nicht gefunden"), die Startseite nennt nur noch Mietpreisbremse, Mieterhöhung, Mietspiegel, Modernisierung. Deren ~2.000 Anzeigen laufen ausschließlich auf die Mietpreisbremse. **Die Angabe „Conny = kostenlos + Erfolgsprovision für Nebenkosten" in den Altdokumenten ist überholt.**

**Was das zusammen bedeutet:** Zwei Marktteilnehmer haben sich aus dem bezahlten Privatkunden-Geschäft zurückgezogen — Conny aus dem Produkt, Mineko aus Paid Social für Privatkunden (dessen 10 aktive Meta-Anzeigen zielen sämtlich auf Gewerbemieter mit 8.500–12.200 € Durchschnitts-Überzahlung). Das ist der stärkste externe Beleg dafür, dass bezahlte Werbung bei niedrigem Ticket in dieser Nische nicht trägt.

**Indirect:**
- **Nichts tun und zahlen** — der eigentliche Hauptwettbewerber.
- **ChatGPT/Claude selbst fragen** — kostenlos, ohne Benchmarks und Fristenlogik. Wachsende Bedrohung.

**Indirect (konfliktärer Ansatz):**
- **Nichts tun und zahlen** — der eigentliche Hauptwettbewerber. Die meisten Mieter prüfen gar nicht.
- **ChatGPT/Claude selbst fragen** — kostenlos, aber ohne Benchmarks, ohne Fristenlogik und ohne belastbares Ergebnis. Wachsende Bedrohung.

## Differentiation

**Key differentiators:**
1. **Privatsphäre als Architektur, nicht als Versprechen.** Prüfung, PDF-Extraktion und OCR laufen im Browser. Alle direkten Wettbewerber verlangen einen Upload. ⚠️ Die Aussage muss lauten „client-seitig by default, zwei ausdrücklich eingewilligte Ausnahmen" — **nie** ein Absolutversprechen.
2. **Deterministisch statt Blackbox.** 10 feste Regeln, jede mit Paragraf-Zitat. Das LLM darf erklären, aber nie bewerten. Zugleich die RDG-Absicherung (näher am zulässigen Smartlaw-Modell, BGH I ZR 113/20, als jeder KI-Wettbewerber).
3. **Instant und günstig.** 60 Sekunden / 9,90 € in der Lücke zwischen Mineko (49–89 €, 5 Tage) und Gratis-Angeboten ohne Tiefe.
4. **Kein Account, keine E-Mail, kein Abo.** Reibungsloser als jeder Wettbewerber.
5. **Der Widerspruchsbrief ist im Preis** — bei Mineko kostet die Durchsetzung extra.

**Why customers choose us:** Weil sie in dem Moment, in dem sie den Brief in der Hand halten, in unter einer Minute eine belastbare Antwort bekommen, ohne sich anzumelden und ohne ihre Abrechnung irgendwo hochzuladen.

## Objections

| Einwand | Antwort |
|---|---|
| „Woher weiß ich, dass das stimmt?" | Jeder Befund nennt die Rechtsgrundlage im Klartext (§, Absatz). Feste Regeln, keine KI-Meinung. Der Gratis-Check zeigt den größten Befund komplett — man sieht die Qualität vor dem Kauf. |
| „Ist das Rechtsberatung? Darf der das?" | Nein, und das steht überall dran: automatisierte Plausibilitätsprüfung, keine Rechtsberatung im Sinne des RDG. Für den Streitfall verweist das Produkt aktiv auf Mieterverein oder Fachanwalt. |
| „9,90 € für ein Stück Software?" | Der typische strittige Betrag liegt dreistellig. Mieterverein 60–120 €/Jahr, Anwalt ab 150 €, Mineko 49 €. Der Gratis-Check zeigt vorher, ob überhaupt etwas zu holen ist. |
| „Muss ich meine Abrechnung hochladen?" | Nein. Prüfung und Texterkennung laufen im Browser. Die zwei KI-Funktionen sind optional, brauchen eine ausdrückliche Einwilligung und haben die manuelle Eingabe als gleichwertige Alternative. |
| „Was, wenn nichts gefunden wird?" | Dann sagt der Gratis-Check das, bevor Geld fließt. ⚠️ Es gibt **keine** Geld-zurück-Garantie — der Gratis-Teil muss die Beweislast tragen. |

**Anti-Persona:** Vermieter und Hausverwaltungen (Interessenkonflikt, und die Copy ist explizit mieterseitig). Menschen mit laufendem Gerichtsverfahren — die brauchen einen Anwalt, nicht ein Tool. Nutzer ohne die Abrechnung zur Hand.

## Switching Dynamics

**Push:** Nachzahlungsforderung im Briefkasten, Frist läuft, Gefühl der Übervorteilung, Ärger über gestiegene Heiz- und CO₂-Kosten.
**Pull:** 60 Sekunden, kostenlos, keine Anmeldung, konkrete Euro-Zahl als Ergebnis, fertiger Brief.
**Habit:** „Wird schon stimmen" — einfach überweisen. Oder: den Zettel auf den Küchentisch legen und vergessen, bis die Frist um ist.
**Anxiety:** „Landen meine Daten irgendwo?", „Ist das seriös oder Abzocke?", „Bringt mir das gegen den Vermieter überhaupt etwas?", „Was, wenn ich mich damit blamiere?"

## Customer Language

⚠️ **Noch keine verifizierten O-Töne.** Es gibt null echte Nutzer. Die folgenden Formulierungen sind aus Foren-/SERP-Sprache abgeleitet, **nicht** zitierfähig. **To do:** 30 echte Formulierungen aus r/wohnen, r/Mietrecht, gutefrage.net und den Bewertungen von Mineko/Conny sammeln (Skill: `customer-research`), dann diesen Abschnitt ersetzen.

**Wie sie das Problem vermutlich beschreiben (unverifiziert):**
- „Nebenkostenabrechnung zu hoch"
- „Soll 600 € nachzahlen, ist das normal?"
- „Vermieter rechnet Verwaltungskosten ab, darf der das?"
- „Abrechnung kam erst jetzt für 2024 — muss ich zahlen?"

**Words to use:** Nebenkostenabrechnung (nicht nur „Betriebskosten" — so sucht niemand), Nachzahlung, prüfen, zu hoch, Frist, Widerspruch, Vermieter, umlagefähig, kostenlos, ohne Anmeldung, 60 Sekunden, dein/deine (Du-Form).

**Words to avoid:**
- „Garantie", „Geld zurück", „Zufriedenheitsversprechen" → Policy verbietet es seit 27.07.2026.
- „Deine Abrechnung verlässt nie dein Gerät" → faktisch falsch wegen der KI-Pfade.
- „Rechtsberatung", „rechtssicher", „anwaltlich geprüft", „Wir setzen deine Ansprüche durch" → RDG-Grenze.
- „93 % aller Abrechnungen sind falsch" → Mineko-Zahl, selektionsverzerrt, werberechtlich angreifbar. Konservativ die DMB-Zahl (~50 %) mit Quellenangabe nutzen.
- „KI-Prüfung" als Hauptbotschaft → widerspricht dem deterministischen USP.

**Glossary (bindende Terminologie, nicht abweichen):**
| Begriff | Bedeutung |
|---|---|
| Ninja-Score | 0–100, Gesamtbewertung der Abrechnung |
| Schnell-Check | die kostenlose Prüfung |
| Komplett-Report | das kostenpflichtige Ergebnis (9,90 €) |
| Widerspruchsbrief | die Mustervorlage für den Vermieter |
| Befunde / Auffälligkeiten / Hinweise | die Prüfergebnisse |
| strittige Gesamtsumme | Summe der beanstandbaren Beträge |
| Prüfbogen / Prüfbericht | die Formular- bzw. Ergebnisseite |
| Einwendungsfrist | 12 Monate ab Zugang (§556 Abs. 3 S. 5 BGB) |
| Belegeinsicht | Recht auf Einsicht in die Originalbelege (§259 BGB) |

## Brand Voice

**Tone:** Sachlich, ruhig, auf der Seite des Mieters — aber ohne Empörungsrhetorik. Kein Marketing-Sprech.
**Style:** Du-Form durchgängig. Ausnahmen in Sie-Form: Rechtstexte (Impressum, Datenschutz, AGB) und der Widerspruchsbrief selbst. Kurze Sätze. Zahlen und Paragrafen statt Adjektive.
**Personality:** präzise · unbestechlich · unaufgeregt · auf deiner Seite · technisch ehrlich

## Proof Points

⚠️ **Es gibt aktuell keine vermarktbaren eigenen Proof Points.** Verifiziert am 28.07.2026:
- Supabase-Funnel: 38 Events, 6 distinct visit_ids — sämtlich Eigentests.
- Stripe: 4 Testmodus-Käufe; genau ein echter Live-Kauf, ebenfalls Eigentest.
- Keine Testimonials, keine Bewertungen, keine Fallstudien, keine Nutzerzahlen.
- Site praktisch nicht indexiert (`site:`-Abfrage bei Bing/DDG leer).

**Was stattdessen als Beleg dienen darf (extern, zitierfähig):**
| Aussage | Quelle |
|---|---|
| Rund jede zweite Nebenkostenabrechnung ist fehlerhaft (2025: 53 %) | Deutscher Mieterbund |
| Ø Betriebskosten 2,67 €/m²/Monat, „zweite Miete" bis 3,68 € | DMB-Betriebskostenspiegel 2024 |
| Einwendungsfrist 12 Monate ab Zugang | §556 Abs. 3 S. 5 BGB |
| Abrechnungsfrist 12 Monate, sonst Nachforderung i. d. R. unwirksam | §556 Abs. 3 S. 2–3 BGB |
| Verwaltung/Instandhaltung/Bankgebühren nicht umlagefähig | §1 Abs. 2 BetrKV |
| Kabel-TV seit 01.07.2024 nicht mehr umlagefähig | TKG-Novelle |
| 50–70 % der Heizkosten verbrauchsabhängig, sonst 15 % Kürzungsrecht | §7, §12 HeizkostenV |

**Ersatz für fehlende Social Proof (Reihenfolge der Beschaffung):**
1. Methoden-Transparenz sichtbar machen („diese 10 Regeln prüfen wir, hier die Paragrafen") — Vertrauen durch Nachvollziehbarkeit statt durch Zahlen.
2. Erste 20–30 echte Nutzer über Community-Kanäle holen, aktiv um Feedback bitten.
3. Ab ~200 anonymisierten Checks: eigene Auswertung für Data-PR (Minekos Playbook).

## Goals

**Business goal:** Break-even bei 3–5 Verkäufen/Monat überschreiten und bis Ende Februar 2027 die Kill-Schwelle schlagen: **≥50 Verkäufe** und **≥1 % Free→Paid-Conversion**. Alles darunter → einstellen oder in Vertragsklar mergen.

**Key conversion action:** Kauf des Komplett-Reports (9,90 €). Vorgelagert: Check-Start (Upload oder manuelle Eingabe).

**Zielwerte:** Besucher→Check-Start ≥25 % · Check→Kauf ≥5 % (gut ≥10 %) · Planungsannahme Free→Paid 3 %.

**Current metrics:** Traffic ~0. Verkäufe real 0. Conversion nicht messbar — **Vercel Web Analytics ist nicht aktiviert**, Search Console nicht eingerichtet. Messbarkeit herstellen ist Voraussetzung für jede Kanalentscheidung.

## Changelog
*Newest first. One line per revision: what changed and why.*
- v1 (2026-07-28) — Initialer Kontext, auto-entworfen aus PRODUCT.md/Business-Case/Research plus verifizierten Ist-Zahlen aus Supabase, Stripe und SERP-Stichproben. Offen: echte Kunden-O-Töne, Preisstrategie nach dem 31.08.2026, Schreibweise der Wortmarke.
