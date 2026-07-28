# Offene Punkte nach dem Launch-Härtungs-Durchgang

Stand: 28.07.2026 · Alles unten ist **bewusst zurückgestellt**, nicht vergessen.
Die drei Bausteine (Rechtsseiten, Fristen-Kalender, Handyfoto) sind live.

## Kosten und Missbrauch

**`api/ai-extract.ts` und `api/ai-report.ts` haben weder Rate Limit noch Origin-Prüfung.**
Beide rufen `verifySession()` — also die Stripe-API — ungedeckelt auf. Damit ist das
Limit auf `/api/verify` (60/h) über einen Nachbarendpunkt umgehbar: `/api/ai-report`
macht denselben `sessions.retrieve` ohne Deckel. Ein Flood erschöpft Stripes
Read-Limit, und dann scheitern die Verifikationen echter zahlender Kundinnen.
Zweitens kauft, wer eine gültige `sessionId` hat, damit unbegrenzt viele
Modellaufrufe. Eine Zahlung, unbegrenzte Kosten.

**`api/ocr-extract.ts` hat keine globale Notbremse**, obwohl seine Kostenexposition pro
IP höher ist als die des Bildpfads (15 Aufrufe/Tag × bis zu 60.000 Zeichen gegen
5 × 3-4 US-Cent). Der Junk-Vorabcheck ist kein Kostendeckel — echter Abrechnungstext
passiert ihn beliebig oft. Die Bremse sitzt am günstigeren Pfad und fehlt am teureren.

**Die Mindestgröße für Bilder schließt die Notbremsen-Lücke nur oberflächlich.**
`MIN_IMAGE_BASE64_BYTES = 5000` verhindert den 8-Byte-Exploit, aber 5000 Zeichen
Füllmaterial sind genauso trivial zu erzeugen und erreichen weiterhin den bezahlten
Modellaufruf. Ein echter Fix bräuchte eine Prüfung auf tatsächliche Dekodierbarkeit
(EOI-Marker oder Decode-Versuch), nicht Länge plus Präfix.

## Nutzbarkeit

**Tageslimits pro IP treffen bei Mobilfunk-NAT die Falschen.** Deutsche Anbieter fahren
CGNAT: Tausende teilen sich eine IPv4. Die sechste Person hinter demselben Gateway liest
beim **ersten** Versuch „Du hast heute schon mehrere Abrechnungen automatisch auslesen
lassen" — eine Aussage, die für sie falsch ist. Der Handyfoto-Pfad ist per Definition
mobil. Für die globale Bremse wurde diese Ehrlichkeitsfrage gelöst, für den Pro-IP-Fall
nicht.

**Der mehrseitige Bildpfad ist gebaut, aber nicht erreichbar.**
`renderPdfPagesToImages` in `src/pdf/renderPages.ts` hat keinen Aufrufer; die Oberfläche
sendet immer genau ein Bild. `MAX_IMAGE_PAGES = 6` ist über die Oberfläche nie erreichbar.
Entweder verdrahten oder die Funktion samt PDF-Budget-Logik entfernen.

## Recht

**§ 356 Abs. 5 Nr. 3 BGB ist ungelöst.** Die Pflicht-Checkbox auf der Paywall holt die
Zustimmung zum vorzeitigen Beginn und die Kenntnis des Rechtsverlusts ein (Nr. 1 und 2).
Die dritte Voraussetzung — beides nochmals auf dauerhaftem Datenträger — fehlt: Die
Stripe-Beleg-E-Mail trägt die Erklärung nicht. Details und zwei Lösungswege stehen in
`docs/stripe-go-live.md`.

**Der Descriptor auf dem Kontoauszug zeigt weiter `VERTRAGSKLAR ANALYSE`.** Das ist
konsistent mit den Rechtstexten, seit diese den Ist-Zustand beschreiben. Eine
Umbenennung auf eine eigene Marke bleibt möglich; dann müssen Impressum und
Datenschutzerklärung mitziehen, und der Wunschname braucht eine DPMA-Recherche.

## Testabdeckung

**Der Regressionstest gegen absolute Datenschutzaussagen deckt nur die generierten
Ratgeber-Seiten ab** (`scripts/__tests__/legalPages.test.ts`) — nicht `Landing.tsx` und
`index.html`, also genau die Stellen, an denen der Fehler dreimal auftrat.

**`src/components/PdfUpload.tsx` und `src/components/Paywall.tsx` haben keine
Komponententests.** Das Projekt hat kein jsdom/Testing-Library. Die Pflicht-Checkbox ist
die einzige technische Umsetzung von § 356 Abs. 5 BGB und wird nur durch drei
Playwright-Skripte abgesichert.

## Betrieb

`GET /api/track` liefert `rateLimitConfigured` — das bedeutet „Umgebungsvariablen
gesetzt", **nicht** „Zähler funktioniert". Der Restfall (Migration oder Schlüssel kaputt)
wird laut: die betroffenen Endpunkte antworten 503. Die Deploy-Reihenfolge steht als
blockierender Schritt in `docs/stripe-go-live.md`.
