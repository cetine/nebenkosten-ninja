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

**Statement Descriptor:** Der Account zeigt aktuell `VERTRAGSKLAR ANALYSE` auf dem Kontoauszug.
Ein Nebenkosten-Kunde sähe also „Vertragsklar" → Verwirrung, Chargeback-Risiko. Zwei Optionen:
- **A (empfohlen, geteilter Account):** Im Dashboard einen kurzen, neutralen *Prefix* setzen
  (Einstellungen → Öffentliche Details, z. B. `CETIN`). Dann `STRIPE_STATEMENT_SUFFIX=NEBENKOSTEN`
  als Vercel-Env setzen → Kunde sieht `CETIN* NEBENKOSTEN`. Ohne konfigurierten Prefix bleibt der
  Suffix **absichtlich ungesetzt** (sonst lehnt Stripe die Session ab).
- **B (sauberste Trennung):** Eigener Stripe-Account nur für Nebenkosten-Ninja — komplett getrennte
  Buchhaltung, eigener Descriptor, eigene §19-Grenze. Kostet eine neue Kontoaktivierung/Verifizierung.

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

- **Öffentliche Angaben** (Einstellungen → Öffentliche Details):
  - Statement Descriptor: `NEBENKOSTEN-NINJA` (erscheint auf Kontoauszügen; ohne
    diesen Eintrag drohen Chargebacks durch „unbekannte Abbuchung")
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
- **Unlock ist Geräte-lokal** (localStorage): Gerätewechsel = kein Zugriff auf den
  gekauften Report. Bewusster MVP-Trade-off (keine Accounts, keine Datenbank).
- **Preisänderung** (z. B. 5 € → 9,90 €): EINE Zeile in `api/_lib/pricing.ts`
  (`PRICE_EUR_CENTS`) — Frontend-Texte und Stripe-Betrag ziehen automatisch mit
  (`PRICE_LABEL` wird überall interpoliert). Danach `vercel --prod`.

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
