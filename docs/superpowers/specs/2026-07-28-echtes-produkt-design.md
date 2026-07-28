# Vom Projekt zum Produkt — Design

Stand: 28.07.2026 · Status: abgestimmt, nicht implementiert
Ziel: Nebenkosten-Ninja bis zum Q4-Peak (Abrechnungswelle ab Oktober) so weit bringen,
dass ein deutscher Mieter es für ein Unternehmen hält und nach dem Kauf nicht allein steht.

## Ausgangslage

Das Produkt ist live und verkauft (Stripe live seit 08.07.2026), hat aber praktisch keinen
Traffic. Damit sind Conversion-Optimierungen Blindflug — dieses Design baut deshalb keine
A/B-Tests, sondern die Grundlagen, ohne die Traffic verpufft.

Leitgedanke: **Der Ninja gibt dir alles mit, was du brauchst.** Vollständige Übergabe statt
Begleitung — konsistent mit einem Produkt ohne Accounts und ohne Datenbank.

Drei Bausteine, in dieser Reihenfolge umzusetzen:

1. **Absender-Identität** — der Kunde sieht überall denselben, echten Absender.
2. **Handyfoto** — der häufigste Realfall (abfotografierte Abrechnung) funktioniert.
3. **Fristen-Kalender** — der Nutzer verpasst die Einwendungsfrist nicht.

Alle drei Bausteine wurden gegen den Code verifiziert; die ursprünglichen Annahmen waren
in wesentlichen Punkten falsch. Die Korrekturen stehen jeweils unter „Ist-Zustand".

---

## Baustein 1 — Absender-Identität

### Problem

Ein Mieter zahlt 9,90 € für etwas Rechtsnahes. Drei Dinge brechen das Vertrauen:

- Auf der Kartenabrechnung und in der Stripe-Beleg-Mail steht ein fremder Produktname
  („Vertragsklar"), weil beide Produkte einen Stripe-Account teilen.
- Die Rechtstexte sind nicht verlinkbar und für Crawler unsichtbar.
- Eine Widerrufsbelehrung existiert überhaupt nicht.

### Ist-Zustand (verifiziert)

- Die Rechtstexte liegen ausschließlich als JSX-Literale in `<details>`-Akkordeons im Footer:
  Impressum (`src/components/Layout.tsx:82-104`), Datenschutz (`:105-160`), AGB (`:161-209`).
  Kein Widerrufstext außer der Verzichtsklausel AGB § 5 (`Layout.tsx:188-194`).
- `index.html:11` setzt ein hartes Canonical auf `https://nebenkosten-ninja.de/` für die
  gesamte SPA; `<div id="root">` (`index.html:140`) ist für einen Crawler ohne JS leer,
  das `<noscript>` (`:141-152`) enthält keinen Rechtstext.
- `vercel.json:8-10` rewritet `/(.*)` → `/`, Dateisystem gewinnt. Statisches HTML unter
  `public/` wird also weiterhin direkt ausgeliefert (Muster: `public/ratgeber/*.html`).
- Die 21 generierten Ratgeber-Seiten haben **keinen** Impressum-Link im Footer
  (z. B. `public/ratgeber/heizkosten.html:323-332`). Die Impressumspflicht gilt pro Seite.
- `scripts/generate-kostenarten.mjs` erzeugt Ratgeber-Seiten **und** `public/sitemap.xml`
  (`renderSitemap`, `:301-312`) aus `PILLARS` + `KOSTENARTEN`. Handische Ergänzungen an
  Sitemap oder Footer werden beim nächsten `npm run generate:seo` überschrieben.
- Stripe: kein `statement_descriptor`, kein `invoice_creation`, kein `customer_email`.
  Der Sanitizer in `api/_lib/core.ts:56-61` kürzt das Suffix hart auf **10 Zeichen**;
  Stripe deckelt Prefix + Suffix zusammen auf 22. `core.ts:50-55` dokumentiert die Falle:
  ein Suffix ohne im Dashboard gesetzten Prefix lässt Stripe die Session **ablehnen**.

### Entwurf

**1.1 Dachmarke.** Beide Produkte bekommen einen gemeinsamen Absender. Arbeitsname:
**Klartext**. Der Name steht dann identisch im Stripe-Account-Namen (Beleg-Mail), im
Descriptor-Prefix (Kontoauszug), im Checkout-Kopf und im Impressum-Zusatz. Nebenkosten-Ninja
und Vertragsklar bleiben die Produktnamen — Klartext ist der Absender dahinter, sichtbar
im Sinne von „ein Anbieter, zwei Werkzeuge".

> **Offen, blockierend für die Umsetzung:** „Klartext" ist ein generisches Wort mit hoher
> Kollisionswahrscheinlichkeit im Marken­register (Medien/Verlag). Vor Verwendung ist eine
> DPMA-Recherche (Klassen 42 und 45) Pflicht. Fallback-Kandidaten, falls belegt:
> „Klarweg", „Klartext Tools", oder der Klarname „Enver Cetin" als Absender.

**1.2 Stripe-Identität.** Drei Änderungen, die zusammen ausgeliefert werden müssen —
einzeln vergrößern sie die Identitätslücke, statt sie zu schließen:

- Account-Name im Dashboard → Klartext (wirkt auf Beleg- und Erstattungs-Mail).
- `statement_descriptor_prefix` im Dashboard → `KLARTEXT` (8 Zeichen).
- `STRIPE_STATEMENT_SUFFIX` → `NKNINJA` (7 Zeichen). Ergebnis auf dem Kontoauszug:
  `KLARTEXT* NKNINJA` = 17 Zeichen, innerhalb des 22-Zeichen-Limits und innerhalb der
  10-Zeichen-Kürzung des eigenen Sanitizers.
- `branding_settings.display_name` pro Session (SDK bestätigt:
  `node_modules/stripe/esm/resources/Checkout/Sessions.d.ts:2078`) → „Nebenkosten-Ninja".
  Das ändert **nur** die Kopfzeile der Checkout-Seite; Beleg und Kontoauszug kommen über
  Account-Name und Prefix.

**Deploy-Reihenfolge ist tragend** (sonst 100 % Checkout-Ausfall):
Dashboard-Prefix setzen → verifizieren → *danach* `vercel env add STRIPE_STATEMENT_SUFFIX`
→ Testkauf. Rollback: `vercel env rm STRIPE_STATEMENT_SUFFIX`.
Der Restricted Key (`Checkout Sessions: Write`) kann den Prefix nicht schreiben — Dashboard
ist der einzige Weg.

**1.3 Rechtsseiten als statisches HTML.** Vier Seiten — `/impressum`, `/datenschutz`,
`/agb`, `/widerruf` — werden als vorgerendertes HTML nach dem Muster von `public/ratgeber/`
erzeugt, **nicht** als Client-Routen in `App.tsx`.

Begründung: Client-Routen würden alle auf `/` kanonisieren und einem Crawler ohne JS
leeren Text liefern. § 5 DDG verlangt „leicht erkennbar und unmittelbar erreichbar" —
eine Seite, die nur per JavaScript existiert und sich selbst auf die Startseite verweist,
erfüllt das nicht belastbar. Statisches HTML löst Auffindbarkeit und Compliance in einem
Schritt und nutzt einen im Repo bereits bewährten Mechanismus.

Umsetzung:
- Die Rechtstexte wandern aus `Layout.tsx` in Datenmodule (eine Datei pro Text), aus denen
  das Generator-Skript die vier Seiten erzeugt. Einzige Quelle der Wahrheit, keine
  Textdopplung. Eine zusätzliche In-App-Ansicht der Texte entfällt — die Akkordeons in
  `Layout.tsx` werden durch Links ersetzt, nicht dupliziert.
- `scripts/generate-kostenarten.mjs` erhält die vier Seiten als zusätzliche Ausgaben und
  nimmt sie in `renderSitemap` auf. Nichts wird von Hand in `public/` gelegt.
- Der Footer-Baustein des Generators bekommt die vier Links — damit erfüllen auch die
  21 Ratgeber-Seiten die Impressumspflicht, die sie heute verletzen.
- `Layout.tsx` verlinkt statt aufzuklappen: `<a href="/impressum">` als echter Seitenaufruf.
  Das gibt Crawlern einen echten Linkgraphen und braucht kein Prop-Drilling durch `Layout`
  (das heute nur `{ children }` entgegennimmt, `Layout.tsx:31`).

**1.4 Widerrufsbelehrung — neu zu schreiben.** `/widerruf` ist kein Umzug: Es gibt keinen
Text. Nötig sind Widerrufsbelehrung **und** Muster-Widerrufsformular nach Art. 246a EGBGB,
inhaltlich abgestimmt auf den §-356-Abs.-5-Verzicht, der im Checkout eingeholt wird
(`api/_lib/core.ts:130-136`) und in AGB § 5 steht.

Dabei zwingend mit aufzulösen: Commit `42ddc26` hat die 14-Tage-Geld-zurück-Zusage aus der
Oberfläche entfernt, während `docs/stripe-go-live.md:82-85` sie weiterhin als Absicherung
für den Fall „bezahlt, aber nicht freigeschaltet" führt. AGB, Runbook und tatsächliche
Kulanzpraxis müssen dieselbe Aussage treffen. Formuliert wird eine freiwillige Kulanz
außerhalb des gesetzlichen Widerrufsrechts — oder gar keine; beides ist zulässig,
Widersprüchlichkeit nicht.

**Ausdrücklich nicht Teil dieses Bausteins:** Trust-Siegel, erfundene Testimonials,
Bewertungssterne ohne echte Bewertungen. Ohne Käufe wären sie erfunden, und in Deutschland
wirken sie eher als Warnsignal.

### Abnahme

- `/impressum`, `/datenschutz`, `/agb`, `/widerruf` liefern per `curl` ohne JS-Ausführung
  den vollständigen Text mit eigenem `<title>` und eigenem Canonical.
- Jede Ratgeber-Seite verlinkt die vier Seiten im Footer.
- `npm run generate:seo` erzeugt alles reproduzierbar; die Sitemap enthält die vier URLs.
- Ein Live-Testkauf zeigt „Nebenkosten-Ninja" im Checkout-Kopf, „Klartext" in der Beleg-Mail
  und `KLARTEXT* NKNINJA` auf dem Kontoauszug.

---

## Baustein 2 — Handyfoto

### Problem

Der Realfall ist: Der Brief liegt auf dem Küchentisch, der Nutzer fotografiert ihn mit dem
Handy. Heute wird dieses Foto abgewiesen, bevor irgendetwas passiert — und zwar stumm.

### Ist-Zustand (verifiziert)

- `PdfUpload.tsx:153` setzt `accept="application/pdf"`, und `:30` verwirft hart:
  `if (!file || file.type !== 'application/pdf') return;` — für Dateiauswahl *und*
  Drag-and-Drop (`:126`). Ein fallengelassenes JPEG erzeugt **keine Fehlermeldung**.
- Canvas-Rendering existiert bereits vollständig: `src/pdf/ocrPdf.ts:60-115` rendert jede
  Seite (`page.render({ canvas, viewport })`, `:92`), gedeckelt auf `MAX_OCR_PAGES = 6` und
  `MAX_CANVAS_DIM = 2200`. Neu ist also **nicht** das Rendern, sondern dass das Bild das
  Gerät verlässt — heute wird nur der erkannte *Text* gesendet.
- `api/_lib/ai.ts` kennt keine Bilder: `ToolCall.user: string` (`:92-100`), der Anthropic-Pfad
  sendet `messages: [{ role: 'user', content: call.user }]` (`:137`), der OpenAI-Pfad ebenso
  reine Strings (`:186-189`). Bildunterstützung ist ein Eingriff in die geteilte
  Schnittstelle und beide Transporte — kein isolierter neuer Endpunkt.
- `isSameOrigin` **fällt offen**: `api/_lib/http.ts:43`, `if (!raw) return true;` — ein
  `curl` ohne `Origin`-Header passiert die Prüfung.
- Es existiert **kein** Rate Limiting, nirgends in `api/` (nur die TODO-Kommentare in
  `api/ocr-extract.ts:12-13` und `api/_lib/http.ts:38-39`).
- `vercel.json` gibt `maxDuration: 60` nur `ai-report.ts` und `ai-extract.ts`;
  `ocr-extract.ts` ruft heute ein kostenpflichtiges Modell im Default-Timeout auf.
- Vorhandener Fehler auf demselben Pfad: Der Client deckelt `rawText` bei 150 000 Zeichen
  (`ocrPdf.ts:113`), der Server lehnt ab 60 000 ab (`ocr-extract.ts:27`) — lange Scans
  scheitern immer mit 400.
- Datenschutz-Widerspruch: `de.pdf.ocrAiConsent` (`src/i18n/de.ts:214`) nennt „OpenAI (USA)",
  während der Code-Default Anthropic ist (`api/_lib/ai.ts:20`, `:107`).

### Entwurf

**2.1 Bilder annehmen.** Statt `image/*` eine explizite Allowlist: `image/jpeg`, `image/png`,
`image/webp`, `image/heic`, `image/heif` plus `application/pdf`. `image/*` ist falsch, weil
iOS über die Dateien-App **HEIC** liefert, das weder Canvas noch die Vision-API akzeptiert —
HEIC wird deshalb angenommen, aber vor dem Versand clientseitig nach JPEG konvertiert;
schlägt das fehl, bekommt der Nutzer eine verständliche Meldung statt Stille. Beide
Annahmestellen (`:30` und `:126`) werden geändert und um einen sichtbaren Ablehnungszweig
für nicht unterstützte Typen ergänzt. Mehrere Fotos in einem Durchgang für mehrseitige
Abrechnungen.

**2.2 Bildextraktion.** Die Render-Schleife aus `ocrPdf.ts` wird zu einer wiederverwendbaren
`renderPdfPagesToImages()` herausgezogen und für beide Fälle genutzt: Fotos direkt,
PDF-Seiten ohne Textebene über den Canvas. `api/_lib/ai.ts` bekommt Bild-Inhaltsblöcke in
`ToolCall` und in beiden Transporten. Budget statt Zeichenlimit: `MAX_STATEMENT_CHARS`
(60 000 Zeichen) ist für Base64 bedeutungslos — es gilt ein Byte-Limit plus Seitenlimit,
so bemessen, dass sechs Seiten unter Vercels ~4,5-MB-Body-Grenze bleiben (Downscale und
JPEG-Qualität werden clientseitig darauf hin gewählt). `AI_PROVIDER`/`AI_MODEL` werden in
Produktion auf ein vision-fähiges Modell gepinnt; der OpenAI-kompatible Default
`google/gemma-4-31b-it:free` (`ai.ts:28`) ist keines und würde still scheitern.

**2.3 Ehrliche Übergabe.** Extrahierte Positionen erscheinen im Prüfbogen als *Vorschlag*
mit sichtbarem Hinweis „aus deinem Foto gelesen — bitte kurz prüfen". Die Regel-Engine
bleibt die einzige Quelle rechtlicher Bewertung. Modellausgaben werden validiert, bevor sie
in Felder wandern — heute reicht `api/_lib/ai.ts:338` (`return { ...result, positions }`)
`sizeSqm`, `periodStart`, `periodEnd`, `nachzahlungEur` und `receivedDate` ungeprüft durch.
Das ist besonders kritisch, weil Baustein 3 auf `receivedDate` eine Rechtsfrist rechnet.

**2.4 Privatsphäre — präzisiert statt aufgegeben.** Mit dem Bildversand ist „deine
Abrechnung bleibt im Browser" als pauschale Aussage nicht mehr haltbar. Die neue Aussage:
Prüfbogen und Regel-Engine laufen weiterhin vollständig lokal; das Bild geht **nur bei
ausdrücklicher Einwilligung pro Upload** an die Extraktion und wird nicht gespeichert.
Der Datenschutztext und `de.pdf.ocrAiConsent` werden im selben Zug korrigiert — sie nennen
heute den falschen Anbieter, was mit Bildern einer namentlich adressierten Abrechnung
erheblich schwerer wiegt als mit Text. Da die Rechtstexte aus Baustein 1 stammen, sind
Baustein 1 und 2 hier gekoppelt: Baustein 2 darf nicht vor der Textkorrektur live gehen.

**2.5 Missbrauchsschutz — Voraussetzung, nicht Nachtrag.** Ein kostenloser Endpunkt, der
ein kostenpflichtiges Vision-Modell aufruft, ist ohne Bremse skriptbar; `isSameOrigin`
schützt nicht, weil es offen ausfällt. Zu spezifizieren sind Speicher (Vercel-KV-artig oder
WAF), Fenster, Limit, Verhalten bei Ausfall des Speichers (fail closed für die KI-Pfade)
und die 429-Meldung in `de.ts`. Das Limit muss `checkout`, `verify` und `track` mit
abdecken, nicht nur die KI-Endpunkte: `POST /api/checkout` ruft ungebremst
`stripe.promotionCodes.list` auf beliebige Nutzereingaben auf (`core.ts:73-80`) — ein
Gutschein-Brute-Force —, und `/api/track` schreibt ungebremst mit dem Supabase-Service-Key.
Ebenfalls in diesem Baustein: `maxDuration` für den neuen Endpunkt **und** für
`ocr-extract.ts` in `vercel.json`, sowie der Zeichenlimit-Konflikt 150 000 / 60 000.

### Abnahme

- Ein Handyfoto (JPEG **und** HEIC) einer Abrechnung führt zu vorbefülltem Prüfbogen.
- Ein nicht unterstützter Dateityp erzeugt eine sichtbare Meldung, kein stilles Verwerfen.
- Sechs gerenderte Seiten überschreiten die Body-Grenze nicht.
- Über dem Limit antwortet der Endpunkt 429 mit deutscher Meldung; ohne `Origin`-Header
  ebenfalls begrenzt.
- Datenschutztext und Consent-Text nennen denselben Anbieter wie der Code.

---

## Baustein 3 — Fristen-Kalender

### Problem

Der stärkste Befund des Produkts ist die 12-Monats-Einwendungsfrist (§ 556 Abs. 3 BGB).
Der Nutzer kauft im Januar, legt den Brief weg, und die Frist verstreicht im Dezember.
Ein Produkt, das den Widerspruch nur ermöglicht, aber nicht auslöst, wird nicht empfohlen.

Gewählt wurde bewusst ein **Kalender-Download statt einer Erinnerungs-E-Mail**: kein Server,
keine Datenbank, keine E-Mail-Adresse. Die Privacy-Positionierung bleibt intakt, es gibt
kein Zustellbarkeits-, Double-Opt-In- oder Newsletter-Abmahnthema, und die Erinnerung
überlebt einen Gerätewechsel besser als jeder `localStorage`-Eintrag. Der Preis: Wir sehen
nie, ob jemand sie nutzt, und haben keinen Kanal, Käufer erneut anzusprechen. Bei null
Traffic ist das günstig — ein Kanal ohne Publikum ist wertlos.

### Ist-Zustand (verifiziert — die ursprüngliche Annahme war falsch)

- **Die Engine berechnet kein Fristdatum.** `src/engine/rules/deadlineCheck.ts:17` rechnet
  `addMonths(periodEnd, 12)` und verwirft das Ergebnis; nur `monthsLate` (eine gerundete
  Zahl in deutschem Fließtext) überlebt. `CheckResult` (`src/engine/types.ts:40-53`) hat
  kein Datumsfeld, `ResultSummary` ebenso wenig. Diese Regel modelliert außerdem die
  *Abrechnungsfrist des Vermieters* — eine **andere** Frist als die Einwendungsfrist des
  Mieters.
- Die Einwendungsfrist entsteht in `src/App.tsx:389-396` und existiert nur als formatierter
  String; das `Date`-Objekt stirbt im `useMemo`. `ResultsDashboard` bekommt lediglich
  `einwendungsfristEnd?: string` (`:17`, `:86`, Banner `:116-120`).
- `receivedDate` ist **optional** (`de.form.receivedDate` = „Abrechnung erhalten am
  (optional)", `src/i18n/de.ts:17`; `UserInput.receivedDate?`, `types.ts:28-29`) und wird
  von der PDF-Extraktion **nie gesetzt** (`App.tsx:303-309` setzt Größe, Zeitraum,
  Nachzahlung, Rohtext — aber nicht das Zugangsdatum), obwohl `ExtractedStatement` und das
  KI-Schema (`api/_lib/ai.ts:321`) das Feld kennen. Für jeden Nutzer, der das Feld
  überspringt, ist die Frist heute leer und das Banner unsichtbar.
- **Rechenfehler:** `addMonths` nutzt `setMonth` (`src/engine/dates.ts:11-14`) — 29.02.2024
  plus 12 Monate ergibt **01.03.2025**. Bei einer Ausschlussfrist ist ein still falscher
  Kalendereintrag schlimmer als keiner.
- `parseDate` erzeugt ein Local-Time-`Date`; ein naives `toISOString()` verschiebt den Tag
  für Nutzer westlich von UTC.
- Download-Muster existiert: `src/components/LetterView.tsx:22-30` (Blob + Object-URL +
  synthetischer `<a>`).

### Entwurf

**3.1 Fundament zuerst.** Eine geteilte Datumsfunktion — Vorschlag `src/engine/dates.ts` —
liefert `{ date: Date, label: string }` für die Einwendungsfrist. Sie ist die einzige Quelle;
der de-DE-String wird **nie** zurückgeparst. `addMonths` wird auf Monatsüberlauf korrigiert
(29.02. + 12 Monate → 28.02.), mit Test.

**3.2 Das Zugangsdatum muss ankommen.** Ohne `receivedDate` gibt es keine Frist. Deshalb:
- Die PDF-/Bild-Extraktion befüllt `receivedDate`, wenn sie es findet — validiert
  (siehe 2.3; ein ungeprüfter Modell-String darf keine Rechtsfrist erzeugen).
- Das Feld verliert das „(optional)" und wird als Nutzen formuliert statt als Pflicht:
  „Zugangsdatum eintragen → wir rechnen deine Einwendungsfrist aus."
- Definierter Leerzustand: Ohne Datum erscheint kein Download-Knopf, sondern genau dieser
  Hinweis mit Sprung ins Feld. Die Lücke wird zum Anstoß, nicht zum toten Element.

**3.3 Der Kalender-Download.** Eine `.ics`-Datei mit **zwei** Terminen aus dem einen Datum:
- „Widerspruch abschicken" — vier Wochen vor Fristende (Puffer für Postlauf und
  Belegeinsicht; das Banner selbst sagt, dass Einwendungen nach dem Datum ausgeschlossen
  sind — eine Erinnerung *am* letzten Tag wäre schlechter Rat).
- „Einwendungsfrist läuft ab" — am Datum selbst.

Titel und Beschreibung nennen die strittige Gesamtsumme und verweisen auf den
Widerspruchsbrief. Technisch: reine Tagestermine (`DTSTART;VALUE=DATE:YYYYMMDD`), niemals
UTC-Zeitstempel, dazu CRLF, `PRODID`, `UID`, `DTSTAMP` und 75-Oktett-Faltung — sonst lehnen
Apple Kalender und Outlook die Datei stillschweigend ab. Das Download-Muster aus
`LetterView.tsx:22-30` wird übernommen und gehärtet (Anker anhängen, Object-URL erst nach
dem Klick freigeben).

**3.4 Kostenlos für alle.** Das Fristen-Banner erscheint heute schon für freie Nutzer
(`ResultsDashboard.tsx:116-120`), während der Brief-Download freischaltpflichtig ist
(`:204`). Der Kalender bleibt frei: Er kostet nichts, ist ein guter Anlass zur Rückkehr und
liefert genau die Dringlichkeit, die den Kauf begünstigt.

### Abnahme

- Bei gesetztem Zugangsdatum erzeugt der Download eine `.ics`, die Apple Kalender, Google
  Kalender und Outlook fehlerfrei importieren, mit zwei Tagesterminen am richtigen Datum.
- Ohne Zugangsdatum erscheint der Hinweis statt des Knopfes.
- Test: 29.02.2024 + 12 Monate ergibt 28.02.2025, nicht 01.03.2025.
- Test: In einer Zeitzone westlich von UTC verschiebt sich kein Termin um einen Tag.

---

## Reihenfolge und Kopplungen

1. **Baustein 1** zuerst und in sich geschlossen — er enthält die Datenschutz- und
   AGB-Korrekturen, auf die Baustein 2 rechtlich aufsetzt.
2. **Baustein 3** kann parallel laufen; er berührt Engine, Formular und Ergebnisansicht,
   nicht die Rechtstexte. Sein Punkt 3.2 (Extraktion befüllt `receivedDate`) hängt jedoch
   an der Validierung aus 2.3 — diese Validierung wird deshalb Teil von Baustein 3, falls 2
   später kommt.
3. **Baustein 2** zuletzt, weil er der größte ist und nicht vor der Textkorrektur aus 1
   live gehen darf.

## Bewusst nicht in diesem Design

- E-Mail-Zustellung, Rechnungs-PDF, Bestellbestätigung. Damit fehlt weiterhin jede
  Kaufbestätigung außer dem Stripe-Beleg — bewusste Entscheidung, aber ein offener Punkt.
- „So prüfen wir"-Seite und Über-mich-Seite.
- Vorjahresvergleich, Antwort-Leitfaden für Vermieterreaktionen, Belegeinsicht-Schreiben.
- Preisänderungen, Upsells, A/B-Tests — ohne Traffic nicht sinnvoll messbar.

## Offene Punkte, die dieses Design nicht löst

- **Markenrecherche „Klartext"** (DPMA, Klassen 42/45) — blockiert Baustein 1.1/1.2.
- **`getUnlockedSessionId()`** (`src/payment/client.ts:129-134`) gibt irgendeine gespeicherte
  bezahlte Session zurück. Ein Kauf schaltet damit `ai-extract` und `ai-report` für beliebig
  viele weitere Abrechnungen frei und unterläuft die Per-Dokument-Freischaltung aus `01641b6`
  / `9e66a36`. Jeder dieser Aufrufe löst zusätzlich ein Stripe-`retrieve` aus. Eigener Fix.
- **Kein Stripe-Webhook.** Der Fall „bezahlt, aber nicht freigeschaltet" hat keine
  automatische Auflösung.
- **Vercel-Pro**, Gewerbeanmeldung, RDG-Kurzgutachten, Rotation des am 08.07.2026 im
  Klartext geposteten `sk_live` — unverändert offen aus `PRODUCT.md`.

## Tests (Voraussetzung für Merge)

Heute deckt `api/_lib/__tests__/core.test.ts` nur Demo-Modus und Report-Key ab. Neu nötig:

- `addMonths` mit Schaltjahr- und Monatsüberlauf.
- `.ics`-Erzeugung: Struktur, Faltung, Tagestermine, Zeitzonenstabilität.
- MIME-Annahme in `PdfUpload` inklusive Ablehnungszweig und HEIC-Konvertierung.
- Validierung der Modellausgabe, insbesondere `receivedDate`.
- Rate-Limit-Verhalten inklusive 429 und Speicherausfall.
- Statische Rechtsseiten: Generator-Ausgabe enthält alle vier Seiten und die Footer-Links.
