# Stripe Go-Live — Runbook

Architektur-Kontext: Der Checkout erzeugt die Position inline (`price_data` aus
`api/_lib/pricing.ts`) — es braucht **kein** Produkt/Price-Objekt im Dashboard, keinen
Webhook und keine Kundenverwaltung. Einzige nötige Verbindung: `STRIPE_SECRET_KEY`.
Verifikation läuft über `GET /api/verify` (Session-Retrieve, `payment_status === 'paid'`).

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
- **Zahlungsmethoden** (Einstellungen → Zahlungsmethoden): Karten + **PayPal** +
  Apple Pay/Google Pay aktivieren (in DE stark; Checkout zeigt sie automatisch).
  Klarna optional; SEPA-Lastschrift für 5–10 € NICHT aktivieren (Rückbuchungsrisiko 8 Wochen).
- **E-Mail-Belege** (Einstellungen → E-Mails): „Belege an Kunden senden" aktivieren —
  ersetzt unsere fehlende Bestell-Mail und ist der Kauf-Nachweis des Kunden.
- **Steuern:** Kleinunternehmer § 19 UStG → Stripe Tax NICHT aktivieren, Preis ist
  Endpreis ohne USt-Ausweis (deckt sich mit AGB § 4).
- **Radar:** Standard-Regeln reichen bei diesem Preispunkt.

## Bekannte Design-Entscheidungen / Grenzen

- **Kein Webhook:** Freischaltung passiert beim Redirect. Schließt jemand den Tab
  zwischen Zahlung und Rückkehr, ist der Kauf bezahlt, aber nicht freigeschaltet →
  der Stripe-Beleg (s. o.) + 14-Tage-Geld-zurück fangen das ab. Bei Volumen später:
  Webhook + Magic-Link per E-Mail.
- **Unlock ist Geräte-lokal** (localStorage): Gerätewechsel = kein Zugriff auf den
  gekauften Report. Bewusster MVP-Trade-off (keine Accounts, keine Datenbank).
- **Preisänderung** (z. B. 5 € → 9,90 €): EINE Zeile in `api/_lib/pricing.ts`
  (`PRICE_EUR_CENTS`) — Frontend-Texte und Stripe-Betrag ziehen automatisch mit
  (`PRICE_LABEL` wird überall interpoliert). Danach `vercel --prod`.

## Was der Stripe-MCP (claude.ai-Connector) kann und was nicht

- Kann: Account-Status prüfen, Produkte/Preise/PaymentLinks anlegen, Zahlungen einsehen.
- Kann NICHT: API-Keys erzeugen/auslesen — den Secret/Restricted Key musst du
  einmalig selbst aus dem Dashboard kopieren (Phase 1.1 bzw. 2.2).
