# Launch-Content — Nebenkosten-Ninja (fertig zum Rausschicken)

Alle Skripte basieren auf den Prüfregeln der Engine (Rechtsgrundlagen geprüft, docs/research/recht.md).
Ton: Du-Form auf Social, kein Marketing-Sprech auf Reddit.

## TikTok/Reels/Shorts (je 20–35 Sek., Face-to-Cam oder Text-Overlay)

### 1. Der Fristen-Hack (stärkster Hook)
**Hook (0–3s):** „Dein Vermieter hat dir eine Nachzahlung geschickt? Dann schau ZUERST auf das Datum."
**Body:** „§556 BGB: Die Abrechnung muss dir spätestens 12 Monate nach Ende des Abrechnungszeitraums zugehen. Abrechnungszeitraum endete 31.12.2024? Dann musste sie bis 31.12.2025 im Briefkasten sein. Kam sie später → die Nachforderung ist in der Regel unwirksam. Komplett. Auch wenn sie inhaltlich stimmt."
**CTA:** „Kostenloser 60-Sekunden-Check – Link in Bio."

### 2. Die 15 %-Heizkosten-Lücke
**Hook:** „Diese eine Zeile in deiner Heizkostenabrechnung kann dir 15 % zurückholen."
**Body:** „Die Heizkostenverordnung schreibt vor: 50 bis 70 % deiner Heizkosten müssen nach VERBRAUCH abgerechnet werden. Steht da ‚100 % nach Wohnfläche'? Dann hast du in der Regel ein Kürzungsrecht von 15 % auf deinen Anteil – §12 HeizkostenV. Bei 1.200 € Heizkosten sind das 180 €."
**CTA:** „Check kostenlos, ob deine Abrechnung betroffen ist."

### 3. Drei Posten, die dein Vermieter dir NICHT berechnen darf
**Hook:** „Wenn eines dieser drei Wörter in deiner Nebenkostenabrechnung steht, zahlst du zu viel."
**Body:** „1. ‚Verwaltungskosten' – nicht umlagefähig, §1 BetrKV. 2. ‚Reparaturen' oder ‚Instandhaltung' – zahlt der Vermieter, nicht du. 3. ‚Kabelgebühren' – seit Juli 2024 komplett verboten (TKG-Novelle). Alle drei kannst du vollständig bestreiten."
**CTA:** „Lad deine Abrechnung in den kostenlosen Check – sie verlässt dabei nicht mal deinen Browser."

### 4. Die CO₂-Zeile, die fast niemand kennt
**Hook:** „Seit 2023 muss dein Vermieter einen Teil deiner Heizkosten übernehmen – steht das in deiner Abrechnung?"
**Body:** „CO2KostAufG: Die CO₂-Kosten der Heizung werden nach einem 10-Stufenmodell aufgeteilt. Je schlechter das Gebäude gedämmt ist, desto mehr zahlt der VERMIETER – bis zu 95 %. Fehlt die Aufteilung in deiner Heizkostenabrechnung? Dann kannst du eine korrigierte Abrechnung verlangen."
**CTA:** „Kostenloser Check prüft das automatisch."

### 5. Vollwartungsvertrag-Trick beim Aufzug
**Hook:** „Wohnst du in einem Haus mit Aufzug? Dann zahlst du wahrscheinlich Reparaturen, die du nicht zahlen musst."
**Body:** „Aufzug-BETRIEB ist umlagefähig – Strom, Wartung, TÜV. Aufzug-REPARATUREN nicht. Der Trick: ‚Vollwartungsverträge' mischen beides. Gerichte akzeptieren deshalb pauschale Abzüge von 20 bis 50 % auf die Position."
**CTA:** „Vergleich deine Aufzugskosten mit dem Bundesschnitt – kostenlos."

### 6. Jede zweite Abrechnung ist falsch (Saison-Opener Q4)
**Hook:** „Gerade Nebenkostenabrechnung bekommen? Es steht 50:50, dass sie Fehler enthält."
**Body:** „Deutscher Mieterbund: Über die Hälfte der geprüften Abrechnungen ist fehlerhaft, im Schnitt geht's um mehrere hundert Euro. Die häufigsten Fehler: falsche Fristen, nicht umlagefähige Posten, überhöhte Einzelpositionen. Alle drei kannst du in 60 Sekunden prüfen – kostenlos, ohne deine Daten hochzuladen."
**CTA:** „Link in Bio. Widerspruchsfrist: 12 Monate ab Erhalt."

## Reddit-Launch-Post (r/Finanzen, Show-off-Samstag / r/wohnen)

**Titel:** Ich habe ein kostenloses Tool gebaut, das eure Nebenkostenabrechnung in 60 Sekunden auf die häufigsten Fehler prüft – komplett im Browser, ohne Upload

**Text:**
Moin! Laut Mieterbund ist etwa jede zweite Nebenkostenabrechnung fehlerhaft, und die wenigsten
prüfen sie – Mieterverein kostet ~90 €/Jahr, Anwalt ab 200 €, Prüfdienste ~49 €.

Ich habe deshalb einen kostenlosen Check gebaut: nebenkosten-ninja.vercel.app

Was er prüft (10 Regeln, jede mit Paragraf):
- 12-Monats-Abrechnungsfrist (§556 BGB – zu spät = Nachforderung meist unwirksam)
- Umlagefähigkeit nach §2 BetrKV (Verwaltung/Reparaturen/Bankgebühren raus)
- Kabel-TV-Verbot seit 07/2024, HeizkostenV 50–70 %-Regel (15 % Kürzungsrecht), CO₂-Aufteilung
- Jede Position gegen den aktuellen Betriebskostenspiegel (€/m²/Monat)

Technisch vielleicht interessant: Die komplette Analyse läuft client-seitig im Browser –
eure Abrechnung wird nirgendwo hochgeladen (auch der PDF-Parser läuft lokal). Keine
Registrierung, keine Cookies-Orgie.

Der Basis-Check ist kostenlos und bleibt es. Geld verdiene ich nur, wenn ihr den
Detail-Report mit fertigem Widerspruchsbrief wollt (kleiner Einmalbetrag, steht transparent
auf der Seite). Kein Abo, kein Datenverkauf. Ist keine Rechtsberatung, sondern eine
Plausibilitätsprüfung – für den Streitfall gehört das Ergebnis zu Mieterverein oder Anwältin.

Feedback sehr willkommen, besonders: Welche Fehler habt ihr in euren Abrechnungen gefunden?

## gutefrage.net / Foren-Antwort-Template

> Kurzfassung zur Einordnung: (1) Prüf zuerst das Zugangsdatum – kam die Abrechnung später
> als 12 Monate nach Ende des Abrechnungszeitraums, ist die Nachforderung nach §556 Abs. 3
> BGB in der Regel unwirksam. (2) Such nach Posten wie „Verwaltung", „Reparaturen",
> „Instandhaltung" – die sind nicht umlagefähig (§1 BetrKV). (3) Vergleich die großen
> Positionen in €/m²/Monat mit dem Betriebskostenspiegel (Heizung+Warmwasser Ø 1,32 €).
> Du hast 12 Monate ab Erhalt Zeit für Einwendungen. Es gibt kostenlose Online-Checks
> dafür (z. B. nebenkosten-ninja.vercel.app – läuft im Browser, ohne Upload) und für den
> Streitfall den örtlichen Mieterverein.

## Data-PR-Vorlage (ab ~200 anonymisierten Checks, Q4)

Headline: „Auswertung von X anonym geprüften Nebenkostenabrechnungen: Y % enthalten
mindestens eine Auffälligkeit – im Schnitt Z € strittig"
Verteiler: openPR, pr-echo, Lokalredaktionen (dpa-Landesdienste), Haus & Grund als Kontrast-Zitat anfragen.
Hinweis: Zählung client-seitig via aggregiertem Analytics-Event (keine Inhalte!) — vor Umsetzung Datenschutztext ergänzen.
