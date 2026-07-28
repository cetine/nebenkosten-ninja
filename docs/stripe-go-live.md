# Stripe Go-Live — Runbook

Architektur-Kontext: Der Checkout erzeugt die Position inline (`price_data` aus
`api/_lib/pricing.ts`) — es braucht **kein** Produkt/Price-Objekt im Dashboard, keinen
Webhook und keine Kundenverwaltung. Einzige nötige Verbindung: `STRIPE_SECRET_KEY`.
Verifikation läuft über `GET /api/verify` (Session-Retrieve: `payment_status === 'paid'`
UND `metadata.product === 'nebenkosten-ninja'`).

## ⚠️ Wichtigster Kontext: geteilter Account mit Vertragsklar

Der verbundene Stripe-Account (`acct_1RsRR02aYP1cJiwg`, Anzeigename **„Vertragsklar"**) ist
**live und voll funktionsfähig** (`charges_enabled`, `payouts_enabled`, Comdirect-Konto
hinterlegt, Identität verifiziert). Nebenkosten-Ninja würde denselben Account nutzen. Daraus
folgen drei Dinge, die der Code bzw. dieses Runbook adressieren:

1. **Umsatztrennung (im Code gelöst):** Jede Session trägt `metadata.product = 'nebenkosten-ninja'`
   (Session + PaymentIntent). Reporting/Export: im Dashboard nach diesem Metadatum filtern.
2. **Verify-Sicherheit (im Code gelöst):** `verifySession` schaltet nur frei, wenn die Session
   *bezahlt ist UND* dieses Metadatum trägt — eine bezahlte Vertragsklar-Session-ID kann den
   Nebenkosten-Report also nicht freischalten.
3. **§19 UStG (deine Aufgabe):** Die Kleinunternehmer-Grenze (25.000 €/Jahr) gilt **pro Person,
   nicht pro Produkt** — Vertragsklar- und Nebenkosten-Umsätze **addieren sich**. Im Blick behalten;
   bei Überschreitung wird USt-Pflicht ausgelöst und die AGB/Preis-Auszeichnung muss angepasst werden.

## Absender-Identität (Dachmarke)

Ziel: Checkout-Seite, Beleg-E-Mail und Kontoauszug nennen denselben Absender.

| Sichtbar wo | Quelle | Wert |
|---|---|---|
| Kopfzeile Checkout | Code, `branding_settings.display_name` | Nebenkosten-Ninja |
| Beleg- und Erstattungs-E-Mail | Dashboard → Einstellungen → Geschäftsdaten → öffentlicher Name | Klartext |
| Kontoauszug | Dashboard-Prefix + `STRIPE_STATEMENT_SUFFIX` | `KLARTEXT* NKNINJA` |

Zeichenrechnung: Stripe deckelt Prefix + Suffix bei 22 Zeichen, der eigene Sanitizer
(`api/_lib/core.ts:56-61`) kürzt das Suffix zusätzlich auf 10. `KLARTEXT` (8) + `* `
+ `NKNINJA` (7) = 17 Zeichen. Ein längeres Suffix wird **still** abgeschnitten.

### ⚠️ Deploy-Gate: Rechtsseiten erst nach Schritt 1

Impressum und Datenschutzerklärung sagen dem Kunden bereits jetzt, dass auf Kontoauszug
und Zahlungsbestätigung „Klartext" als Absender stehen kann. Das stimmt erst, sobald der
Dashboard-Anzeigename umgestellt ist (Schritt 1 unten) — bis dahin heißt der Account
weiterhin **„Vertragsklar"**, und die Angabe im Impressum ist nachweislich unzutreffend.
**Die Rechtsseiten (`/impressum`, `/datenschutz`) dürfen daher erst live gehen, nachdem
Schritt 1 der Reihenfolge ausgeführt wurde** — nicht vorher, und nicht "provisorisch mit
Vorbehalt".

### Reihenfolge (nicht vertauschen)

1. Dashboard → Einstellungen → Geschäftsdaten → öffentlichen Namen auf `Klartext` setzen.
2. Dashboard → Einstellungen → Zahlungen → Kontoauszug → Prefix `KLARTEXT` setzen und
   speichern. Stripe verlangt hier eine Freigabe; erst wenn der Prefix aktiv ist, weiter.
3. Erst danach: `vercel env add STRIPE_STATEMENT_SUFFIX` mit dem Wert `NKNINJA`
   (Environment: Production) und neu deployen.
4. Testkauf mit echter Karte über 9,90 €, dann Kontoauszug und Beleg-E-Mail prüfen.

**Warum die Reihenfolge zählt:** Ein gesetztes Suffix ohne Dashboard-Prefix lässt Stripe
die Checkout-Session ablehnen (`api/_lib/core.ts:50-55`) — also jeder Kauf schlägt fehl.

### Rollback

`vercel env rm STRIPE_STATEMENT_SUFFIX` und neu deployen. Der Checkout funktioniert
sofort wieder; der Kontoauszug zeigt dann nur den Dashboard-Prefix.

### Offen

Der Name „Klartext" steht bis zur DPMA-Recherche (Klassen 42 und 45) unter Vorbehalt.
Im Code existiert er an genau einer Stelle: `UMBRELLA_BRAND` in `src/legal/documents.ts`.

## Rate-Limit-Migration (Deploy-Gate)

`api/_lib/rateLimit.ts` schließt bei einem Zähler-Fehler auf `'deny'`-Regeln
(`/api/checkout`, `/api/verify`, `/api/ocr-extract`, `/api/vision-extract`) mit 503 —
gewolltes Fail-Closed-Verhalten (Kopfkommentar dort). `/api/vision-extract` nutzt den
Zähler sogar zweimal (Pro-IP-Flutschutz `RATE_LIMITS.vision` UND die globale Notbremse
`RATE_LIMITS.visionGlobal`), ist also von diesem Gate genauso betroffen wie die anderen
drei. Die Postgres-Funktion, die den Zähler stellt (`bump_rate_limit`, aus
`supabase/migrations/0002_rate_limits.sql`), muss dafür aber bereits existieren,
**bevor** `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` in Vercel (Production) gesetzt
sind. Sind die Variablen bereits gesetzt (z. B. schon für Analytics,
`0001_analytics_telemetry.sql`) und die Migration noch nicht angewendet, antwortet
PostgREST mit 404 auf die fehlende Funktion, `enforceRateLimit` wertet das als
Store-Fehler, und **jeder** Aufruf von `/api/checkout`, `/api/verify`,
`/api/ocr-extract` und `/api/vision-extract` bekommt 503 — der komplette Kauf- und
Foto-Pfad ist bis zur Migration tot. Das ist eine Voraussetzung, keine Empfehlung.

Seit dem Handyfoto-Baustein (Befund C2) gehört **`RATE_LIMIT_IP_SALT`** zu denselben
Voraussetzungen wie `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY`: `enforceRateLimit`
hasht die Client-IP damit, bevor sie je als Zähler-Identifier verwendet wird (siehe
`rateLimit.ts`-Kopfkommentar, Abschnitt „IP handling"), statt sie im Klartext in
`public.rate_limits` zu speichern. Fehlt das Salt, bleibt der Pro-IP-Zweig **jeder**
Regel (checkout/verify/track/ocr/vision) inert — genau wie bei fehlenden
Supabase-Variablen, nur unabhängig davon steuerbar. `.env.example` dokumentiert die
Variable; ein zufälliger String genügt (`openssl rand -hex 32`).

### Reihenfolge (nicht vertauschen)

1. Migration gegen das Production-Projekt anwenden — `supabase link` (falls noch
   nicht verknüpft) + `supabase db push`, oder das
   `mcp__supabase__apply_migration`-Tool — **bevor** Schritt 3.
2. Prüfen, dass `bump_rate_limit` existiert: `supabase migration list` zeigt
   `0002_rate_limits` als applied, oder ein Testaufruf gegen
   `POST {SUPABASE_URL}/rest/v1/rpc/bump_rate_limit` (mit dem Service-Key, Body
   `{"p_bucket":"track","p_identifier":"smoke-test","p_window_seconds":3600}`)
   liefert eine Zahl statt eines 404.
3. Erst danach `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` **und** `RATE_LIMIT_IP_SALT`
   in Vercel (Production) setzen, falls noch nicht geschehen — oder, falls sie es
   schon sind, jetzt neu deployen.
4. Nach dem Deploy: `GET /api/track` prüfen. `rateLimitConfigured: true` bestätigt,
   dass sowohl der Zähler-Store als auch das IP-Salt konfiguriert sind (siehe
   `api/_lib/rateLimit.ts`, `isRateLimitConfigured()`).

**Warum die Reihenfolge zählt:** Die Variablen ohne die Funktion legen den
Kaufpfad lahm (503 auf jeden Request, siehe oben). Die Funktion ohne die
Variablen ist dagegen harmlos: `enforceRateLimit` bleibt dann im "nicht
konfiguriert"-Zustand (siehe `rateLimit.ts`-Kopfkommentar) und limitiert einfach
noch nicht — die Migration kann also risikofrei vorgezogen werden, die
Variablen nicht. `RATE_LIMIT_IP_SALT` ist von der Migration unabhängig, aber
denselben Vorbehalt wert: ohne Salt limitiert derselbe Pro-IP-Zweig ebenfalls
noch nicht, unabhängig davon, ob Supabase längst konfiguriert ist.

### Rollback

```
vercel env rm SUPABASE_URL production
vercel env rm SUPABASE_SERVICE_ROLE_KEY production
vercel env rm RATE_LIMIT_IP_SALT production
vercel --prod
```

`enforceRateLimit` fällt zurück in den "nicht konfiguriert"-Zustand (kein 503
mehr vom Rate Limiter) — Checkout/Verify/OCR-KI/Foto-KI funktionieren sofort
wieder, nur ohne Kostenbremse, bis die Migration nachgeholt und die Variablen
erneut gesetzt werden.

## Widerrufsverzicht — dauerhafter Datenträger (Deploy-Gate)

§ 356 Abs. 5 BGB verlangt für das vorzeitige Erlöschen des Widerrufsrechts bei digitalen
Inhalten drei Dinge: (1) eine ausdrückliche Zustimmung zum vorzeitigen Beginn, (2) eine
davon **getrennte** Bestätigung, dass die Kundin dadurch ihr Widerrufsrecht verliert, und
(3) beides zusätzlich auf einem **dauerhaften Datenträger** (z. B. per E-Mail).

(1) und (2) werden seit diesem Commit über eine Pflicht-Checkbox auf der Paywall
eingeholt (`src/components/Paywall.tsx`, Texte `de.paywall.widerrufConsent` /
`widerrufConsentRequired`) — vor dem Redirect zu Stripe, nicht erst dort.

**(3) ist heute ungelöst — dokumentiert, keine stille Lücke.** Die Stripe-Standard-
Beleg-E-Mail (aktivierbar unter Einstellungen → E-Mails → „Belege an Kunden senden",
siehe Phase 3 oben) bestätigt nur Betrag und Kaufzeitpunkt; sie trägt nicht den
Wortlaut der beiden Erklärungen. Ohne (3) ist die vorzeitige Erlöschung des
Widerrufsrechts rechtlich nicht vollständig abgesichert — eine Kundin könnte den Vertrag
nach Erhalt des Reports formal weiterhin widerrufen, obwohl sie auf der Paywall
zugestimmt hat.

Zwei Wege, das zu schließen (keiner ist heute umgesetzt):
- **Beleg-Fußzeile:** individuellen Text in der Stripe-Beleg-E-Mail hinterlegen. Das
  `custom_text.submit.message`-Feld (bereits genutzt, `api/_lib/core.ts:134-139`) landet
  nur auf der Checkout-Seite selbst, nicht in der Beleg-Mail — dafür bräuchte es eine
  Dashboard-Einstellung bzw. ein Stripe-Support-Ticket für individuellen Beleg-Text
  (nicht per API steuerbar, Stand heute).
- **Eigene Bestätigungs-Mail:** nach erfolgreicher Verifizierung (`api/verify.ts`) eine
  eigene E-Mail mit dem vollständigen Wortlaut beider Erklärungen und dem Kaufzeitpunkt
  an die Kundin senden. Braucht (a) einen E-Mail-Versand, den es heute nicht gibt (Resend,
  Postmark o. ä.) und (b) die Kunden-E-Mail-Adresse, die aktuell nirgends erfasst wird
  (Stripe Checkout erfasst sie zwar, der Server liest sie aber nicht aus).

**Vor einem echten Produktivstart mit echten Zahlungen ist das zu klären** — wie die
anderen Deploy-Gates in diesem Dokument. Bis dahin bleibt es ein bewusstes,
dokumentiertes Risiko.

## Phase 1 — Test-Modus lokal (5 Minuten, gefahrlos)

1. Stripe-Dashboard → Testmodus → Entwickler → API-Schlüssel → **Geheimschlüssel (sk_test_…)** kopieren.
2. Im Projekt: `.env` anlegen (gitignored) mit `STRIPE_SECRET_KEY=sk_test_...`
3. Vollautomatischer Test mit Testkarte 4242…:
   ```bash
   python3 ~/.claude/skills/webapp-testing/scripts/with_server.py \
     --server "npm run dev" --port 5173 -- python3 e2e/test_stripe_checkout.py
   ```
   Erwartung: „STRIPE TEST-MODE CHECKOUT: ALL CHECKS PASSED" — d. h. echter
   Stripe-Checkout → Redirect → Verify → Freischaltung → Widerspruchsbrief.

## Phase 2 — Live-Schaltung

1. **Account aktivieren** (falls noch nicht): Dashboard-Banner „Konto aktivieren" —
   Gewerbedaten, Bankkonto (Auszahlung), Identität.
2. **Restricted Key statt Vollzugriff** (empfohlen): Entwickler → API-Schlüssel →
   „Eingeschränkten Schlüssel erstellen" → nur **Checkout Sessions: Schreiben**
   (deckt Erstellen + Abrufen ab). Name: `nebenkosten-ninja-vercel`.
3. Key in Vercel setzen (nur Production):
   ```bash
   cd ~/Projects/nebenkosten-ninja
   vercel env add STRIPE_SECRET_KEY production   # Wert: rk_live_... einfügen
   vercel --prod
   ```
4. **Smoke-Test in Produktion:** einen echten Kauf mit eigener Karte machen
   (5 € / aktueller Preis), Freischaltung prüfen, danach im Dashboard erstatten
   (Gebühr ~0,33 € geht dabei verloren — bewusster Testpreis).

## Phase 3 — Dashboard-Einstellungen (einmalig, ~10 Min)

- **Öffentliche Angaben** (Einstellungen → Öffentliche Details): öffentlicher Name und
  Statement-Descriptor-Prefix — siehe „Absender-Identität (Dachmarke)" oben für Werte und
  die verbindliche Reihenfolge (falsch herum = 100 % Checkout-Ausfall).
  - Support-E-Mail = die im Impressum genannte Adresse
- **Zahlungsmethoden** (Einstellungen → Zahlungsmethoden): Bereits aktiv auf dem Account sind
  Karte, Klarna, Link, Amazon Pay, Revolut u. a. — **PayPal fehlt** und ist in DE für
  Impulskäufe conversion-relevant → aktivieren (Capability beantragen). Apple Pay/Google Pay
  laufen über „Karte" automatisch. SEPA-Lastschrift für einen 5–10-€-Artikel NICHT aktivieren
  (8 Wochen Rückbuchungsrisiko). Der Checkout zeigt aktivierte Methoden automatisch an.
- **E-Mail-Belege** (Einstellungen → E-Mails): „Belege an Kunden senden" aktivieren —
  ersetzt unsere fehlende Bestell-Mail und ist der Kauf-Nachweis des Kunden.
- **Steuern:** Kleinunternehmer § 19 UStG → Stripe Tax NICHT aktivieren, Preis ist
  Endpreis ohne USt-Ausweis (deckt sich mit AGB § 4).
- **Radar:** Standard-Regeln reichen bei diesem Preispunkt.

## Bekannte Design-Entscheidungen / Grenzen

### Bezahlt, aber nicht freigeschaltet

Es gibt keinen Webhook. Wenn eine Zahlung durchgeht, die Freischaltung aber nicht
ankommt (Browser geschlossen, localStorage verloren, Gerätewechsel), ist der einzige
Beleg der Kundin die Stripe-Zahlungsbestätigung per E-Mail.

Vorgehen: Zahlung im Stripe-Dashboard anhand von Betrag und Zeitpunkt verifizieren,
dann per Kulanz erstatten (Stripe → Payment → Refund). Es gibt **keine** beworbene
Geld-zurück-Garantie — die Zusage wurde mit Commit `42ddc26` aus der Oberfläche
entfernt. Kulanz bleibt Einzelfallentscheidung und wird nirgends als Anspruch
dargestellt.

### Weitere Design-Entscheidungen

- **Unlock ist Geräte-lokal** (localStorage): Gerätewechsel = kein Zugriff auf den
  gekauften Report. Bewusster MVP-Trade-off (keine Accounts, keine Datenbank).
- **Preisänderung** (z. B. 5 € → 9,90 €): EINE Zeile in `api/_lib/pricing.ts`
  (`PRICE_EUR_CENTS`) — Frontend-Texte und Stripe-Betrag ziehen automatisch mit
  (`PRICE_LABEL` wird überall interpoliert). Danach `vercel --prod`.
- **Bei Volumen später:** Webhook + Magic-Link per E-Mail — löst sowohl das
  „bezahlt, aber nicht freigeschaltet"-Problem (Webhook statt reinem Client-Redirect)
  als auch den Geräte-lokalen Unlock (Magic-Link macht den Report von jedem Gerät
  abrufbar). Bewusst zurückgestellt, solange Volumen und Aufwand das nicht rechtfertigen.

## Was der Stripe-MCP (claude.ai-Connector) kann und was nicht

- Kann: Account-Status prüfen, Produkte/Preise/PaymentLinks anlegen, Zahlungen einsehen.
- Kann NICHT: API-Keys erzeugen/auslesen — den Secret/Restricted Key musst du
  einmalig selbst aus dem Dashboard kopieren (Phase 1.1 bzw. 2.2).

## Gutscheincodes (100 %) — wichtige Falle

Ein 100 %-Rabattcode darf im **Live-Modus** NICHT über Stripes eingebautes Promo-Feld
(`allow_promotion_codes`) eingelöst werden — Stripe lehnt die Reduktion auf exakt 0 € dort
ab ("Code ungültig"). Im Testmodus geht es, daher fällt es lokal nicht auf. Deshalb:

- Der Code wird über ein **eigenes Feld auf der Paywall** ("Gutscheincode?") eingegeben und
  **server-seitig** in `createCheckout` via `discounts: [{ promotion_code }]` angewendet
  (dann zeigt Stripe direkt 0 € + "Bestellung abschließen").
- **Coupons können produktgebunden sein.** Der bestehende `enver`-Code (Vertragsklar, 73×
  genutzt) ist an das Vertragsklar-Produkt gebunden und gilt NICHT für Nebenkosten
  ("does not apply to anything in this order"). Für Nebenkosten immer einen eigenen,
  unbeschränkten 100 %-Coupon anlegen.
- Aktiver Code: **`NINJA`** (100 %, Live promo `promo_1TqxHh…` → Coupon `w4INmsHT`).
  Kundennutzung: Paywall → "Gutscheincode?" → `NINJA` → "Report freischalten".
- Neue Codes anlegen: Dashboard → Produktkatalog → Gutscheincodes (oder API
  `POST /v1/coupons` + `POST /v1/promotion_codes`). Kein Code-Deploy nötig — die App
  schlägt jeden aktiven Code zur Laufzeit nach.
