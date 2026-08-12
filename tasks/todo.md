# Plan: SEO-Offensive (2026-08-11)

Grundlage: Recherche-Workflow mit 5 unabhängigen Audits + adversarialer Gegenprüfung
(17 Befunde bestätigt, 7 widerlegt, 79 Keywords). Vollständiger Recherchebericht: `docs/seo/audit-2026-08-11.md`.

**Entscheidungen (mit dem Betreiber abgestimmt):**
- Anrede: **überall duzen**. Die Ratgeber-Seiten siezen bisher, die App duzt — der Bruch sitzt
  mitten im Funnel. Ratgeber wird umgestellt, App bleibt.
- Umfang dieser Sitzung: Welle 1 + 2 vollständig, dazu die 4 Content-Seiten mit der
  schwächsten beobachteten Konkurrenz.

**Korrektur am Rechercheplan:** `/ratgeber/verwaltungskosten` kann keine generierte Kostenart-Seite
sein. `KOSTENARTEN` muss laut `src/engine/__tests__/kostenartenData.test.ts` exakt den
Engine-Benchmarks entsprechen; Verwaltungskosten sind nicht umlagefähig und haben deshalb keinen
Vergleichswert. Die Seite wird handgeschrieben wie die Pillar-Seiten.

---

## Welle 1 — Fundament

- [ ] 1.1 Search Console: **bereits verifiziert** (DNS-TXT liegt). Offen für den Betreiber:
      Sitemap einreichen, Indexabdeckung ablesen, Bing per GSC-Import nachziehen.
- [ ] 1.2 Vercel Analytics auf die 25 statischen Seiten (Template → Generator; Footer-Sync
      trägt es in die 5 Pillar-Seiten). Die Datenschutzerklärung sagt die Messung bereits zu.
- [ ] 1.3 Quellenangabe der Fehlerquote vereinheitlichen — App wurde korrigiert, 7 weitere
      Fundstellen schreiben sie weiter dem DMB zu. Dazu die zwei widersprüchlichen
      Streitbetrags-Spannen (100–300 € vs. 200–500 €) auf eine bringen.
- [ ] 1.4 FAQ-Wortlaut im Startseiten-JSON-LD an den tatsächlich gerenderten Text angleichen.
- [ ] 1.5 Startseite crawlbar machen: Build-Zeit-Prerendering der echten `Landing`-Komponente
      (`renderToString` + `hydrateRoot`) statt eines zweiten, handgepflegten Textes.
      Begründung: genau die Duplikation hat schon einmal zur DMB-Drift über 15 Stellen geführt.

## Welle 2 — Bestand

- [ ] 2.1 Grammatik-Fingerabdruck: „Sind Ihre Grundsteuer zu hoch?", „zum Beispiel
      brennstoffkosten", „unter anderem: reparaturen" — auf 15 Seiten, je zweimal (sichtbar
      und im JSON-LD). Zusammen mit der Umstellung auf „du".
- [ ] 2.2 Jahreszahl im Title mit ehrlicher Datenbasis: „… 2026: umlagefähig? (Daten 2024)".
- [ ] 2.3 Kabelgebühren + Grundsteuer inhaltlich zuspitzen (Stichtag 01.07.2024, Grundsteuerreform).
- [ ] 2.4 Sichtbare Breadcrumb + Geschwister-Verlinkung der Kostenarten untereinander.
- [ ] 2.5 Widerspruchs-Mustertext sichtbar veröffentlichen (generische Briefhülle, ohne Befundzeilen).
- [ ] 2.6 Mineko-Markennennung entschärfen (5× kostenlose Werbung für den Marktführer).
- [ ] 2.7 Primärquellen verlinken (gesetze-im-internet.de je Paragraf) — 0 Beleglinks auf 21 Seiten.
- [ ] 2.9 Autorenzeile: `Person` statt `Organization`, sichtbar und im Schema.
- [ ] 2.10 Marke auf „Nebenkosten-Ninja" vereinheitlichen; Startseiten-Title auf Tool-Intent
      umstellen, damit sie nicht mehr mit der Pillar-Seite kollidiert.
- [ ] 2.11 Cache-Header für gehashte Assets (`/assets/*` wird mit `max-age=0` ausgeliefert).
- [ ] 2.13 Favicon (`/favicon.ico` liefert 404, die 25 statischen Seiten haben kein Icon).
- [ ] 2.14 Hub ausbauen: Status-Spalte, Heizkosten-Kombiwert, korrekte Artikelzahl.
- [ ] 2.15 Promo-Preis im Schema (Seite zeigt 7,92 €, Schema und llms.txt behaupten 9,90 €).

## Welle 3 — vier neue Seiten (schwächste beobachtete Konkurrenz)

- [ ] 3.1 `/ratgeber/formelle-fehler-nebenkostenabrechnung` — ein Formfehler kippt die gesamte
      Nachforderung. Stärkstes Kaufargument der Nische, SERP ohne Autoritätsdomain.
- [ ] 3.2 `/ratgeber/nachzahlung-nebenkosten` — 3 von 6 Treffern sind Foren. Höchste
      Zahlungsbereitschaft, Nutzer steht unter 30-Tage-Frist.
- [ ] 3.3 `/ratgeber/heizkosten-kuerzen-15-prozent` — beweisbar gewinnbar: ein Einzelunternehmer
      ohne Werbebudget steht dort auf Platz 1.
- [ ] 3.4 `/ratgeber/verwaltungskosten` — einzige echte Kostenarten-Lücke, beide Hauptkonkurrenten
      haben die Seite. Handgeschrieben (siehe Korrektur oben).

## Abschluss

- [ ] Jedes Aktenzeichen einzeln gegen eine Rechtsdatenbank prüfen, bevor es veröffentlicht wird.
- [ ] `npm run generate:seo`, `seo:snapshot`, Tests, Lint, Build grün.
- [ ] Deploy erst nach Freigabe — Live-Zahlungsprodukt.

## Bewusst NICHT umgesetzt

- Stadtseiten / Bundesland-Seiten / programmatische Kombinationsseiten: das March-2026-Core-Update
  adressiert „scaled content abuse" ausdrücklich, und eine 18 Tage alte Domain ohne Backlinks
  bekommt tausende Template-URLs ohnehin nicht gecrawlt. Streicht die Empfehlung
  „programmatisch pro Stadt ausbaubar" aus `docs/research/seo-nachfrage.md:40`.
- Preisvergleichstabelle mit namentlichen Wettbewerbern: §6 Abs. 2 UWG.
- Eigene „Fehlerstatistik" als Pressemeldung: die Datenbank enthält ~11 überwiegend selbst
  erzeugte Läufe. Wäre §5 UWG.
- llms.txt als Kanal ausbauen: Google unterstützt sie nicht, nur Perplexity wertet sie aus.
  Zeile 13 wird korrigiert, mehr nicht.

## Review

Alles oben Aufgeführte ist umgesetzt. Tests 409/409 grün, Lint sauber, Build grün,
`seo:verify` 25 Seiten ohne Verstoß. Nicht deployed — Live-Zahlungsprodukt, Freigabe steht aus.

**Was messbar anders ist**

| | vorher | nachher |
|---|---|---|
| Sichtbarer Text der Startseite ohne JavaScript | 641 Zeichen | 6.347 Zeichen |
| Ratgeber-Seiten mit Reichweitenmessung | 0 von 25 | 25 von 25 |
| Interne Links je Kostenart-Seite | 4, alle nach oben | 8, davon 3 zu verwandten Themen |
| Links auf Primärquellen (Gesetzestexte) | 0 auf 21 Seiten | auf jeder Seite |
| URLs in der Sitemap | 26 | 30 |
| Fundstellen mit falscher Quellenzuschreibung | 7 | 0, plus Regressionstest |

**Zwei Korrekturen am Audit**, beim Umsetzen selbst nachgeprüft:
- Die Search Console ist **bereits verifiziert** (DNS-TXT liegt). Befund 1.1 war überholt.
- Das Schema nennt zu Recht 9,90 €: Das ist der Listenpreis, die 7,92 € erscheinen erst nach
  Eingabe des Codes im Checkout. Befund 2.15 war falsch.

**Entscheidungen, die ich beim Bauen getroffen habe**
- Marke auf „Nebenkosten Ninja" mit Leerzeichen vereinheitlicht (135 Vorkommen gegen 62), nicht
  auf die Bindestrich-Variante. Das ist auch die sichtbare Wortmarke in beiden Komponenten.
- Kein Jahr im Title der Kostenarten-Seiten. „2024" wirkt 2026 veraltet, „2026" wäre eine
  irreführende Angabe nach §5 UWG, weil es keinen 2026er Vergleichswert gibt. Das Abrechnungsjahr
  steht stattdessen prominent auf der Seite und in der Meta-Description.
- Prerendering der echten `Landing`-Komponente statt eines handgeschriebenen Textblocks. Der
  Audit hielt das für Over-Engineering; ein zweiter, parallel gepflegter Startseitentext ist aber
  genau die Konstruktion, die schon einmal zu einer Aussage mit zwei Quellen an 15 Stellen geführt hat.
- Fehlende handgeschriebene Seiten werden vom Generator mit Warnung übersprungen statt in die
  Sitemap aufgenommen. Eine Sitemap, die einen 404 meldet, ist teurer als ein fehlender Eintrag.

**Was der Betreiber selbst tun muss** (kein Repo-Zugriff möglich)
- Sitemap in der Search Console einreichen und die Indexabdeckung ablesen. Das ist ab jetzt die
  wichtigste Wochenzahl. Wenn die Kostenarten-Seiten unter „Gecrawlt, zurzeit nicht indexiert"
  stehen, ist die Content-Strategie neu zu bewerten, bevor weitere Seiten entstehen.
- Bing Webmaster Tools per Import aus der Search Console. Bing speist die ChatGPT-Suche.

**Störung während der Umsetzung**
Das Monats-Ausgabenlimit wurde mitten im Content-Lauf erreicht; 6 von 8 Agenten fielen aus.
Zwei Artikel lagen fertig, aber ungeprüft vor, zwei fehlten. Ich habe die Rechtsprüfung selbst
übernommen (alle 12 BGH-Aktenzeichen gegen dejure.org auf Existenz und Datum, die drei tragenden
zusätzlich auf den Gegenstand) und die zwei fehlenden Artikel selbst geschrieben, mit dem
Verordnungs- und Gesetzestext direkt von gesetze-im-internet.de.

**Für den nächsten Durchgang** (aus dem Audit, hier bewusst nicht umgesetzt)
- Interaktiver Rechner unter `/nebenkosten-rechner`. Auf 21 Seiten gibt es kein einziges
  Eingabefeld, während 6 bis 7 von 9 Treffern dieser Query-Familie Rechner-Seiten sind.
- `dateModified` aus dem Git-Commit-Datum ableiten statt pauschal zu setzen.
- IndexNow für Bing.
- `SPIEGEL_JAHR` ist eingeführt und zentral; wenn der DMB Mitte Dezember 2026 den nächsten
  Betriebskostenspiegel veröffentlicht, wandert die Konstante und alle Seiten ziehen mit.
  Die 5 Pillar-Seiten und die 4 Themenseiten müssen dabei von Hand nachgezogen werden.
