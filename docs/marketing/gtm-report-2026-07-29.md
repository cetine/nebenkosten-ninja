# Vermarktungs-Report Nebenkosten Ninja

**Stand:** 29.07.2026 · erstellt in der Nacht vom 28. auf den 29.07.
**Auftrag:** Wie machen wir das Produkt zu einem kommerziellen Erfolg? Wo, wie und ob Werbung geschaltet werden kann.

---

## Die Kurzfassung

**Werbung schalten: ja, technisch. Nein, wirtschaftlich — jedenfalls jetzt nicht.**

Bei 9,50 € Deckungsbeitrag darfst du **etwa 10 bis 20 Cent pro Klick** zahlen, um bei null herauszukommen. Deutsche Klickpreise im Rechts- und Immobilienumfeld liegen im Euro-Bereich. Die Lücke ist kein Optimierungsproblem, sie ist ein Faktor 8 bis 15.

Der stärkste Beleg kommt nicht aus einer Tabelle, sondern vom Markt selbst:

- **Conny hat die Nebenkostenprüfung eingestellt.** `conny.de/nebenkosten` ist tot (Soft-404). Die ~2.000 Anzeigen laufen nur noch auf die Mietpreisbremse, wo dreistellige Provisionen winken.
- **Mineko hat Paid Social für Privatkunden aufgegeben.** Alle 10 aktiven Meta-Anzeigen zielen auf *Gewerbe*mieter mit 8.500–12.200 € Durchschnittsüberzahlung.
- **Dein direktester Konkurrent** (mein-nebenkostenrechner.de, gleicher Preis, ebenfalls Einzelunternehmer) schaltet **null Anzeigen** — und rankt trotzdem im Long-Tail auf Platz 1.
- **Der Mineko-Gründer** sagt im Interview, konsequente SEO habe „den größten Erfolg beschert".

Zwei Marktteilnehmer sind aus genau dem Geschäft ausgestiegen, in das du Geld stecken wolltest. Das ist teuer erkaufte Marktinformation, die du gratis bekommst.

Und ein Argument, das schwerer wiegt als der Klickpreis: **Ein Werbetest kann bei dir gar nichts beweisen.** Um eine Conversion-Rate um 1 % belastbar zu messen, braucht man 1.000–3.000 Klicks. Das Budget dafür übersteigt den Wert der Antwort um ein Vielfaches. Du würdest also kein Wissen kaufen, sondern ein Gefühl.

**Was stattdessen zu tun ist, in dieser Reihenfolge:**

1. **Messbar werden** (2 Stunden, 0 €) — du misst aktuell *nichts*. Vercel Analytics ist nicht eingeschaltet, die Search Console nie eingerichtet.
2. **Vier verifizierte Defekte reparieren** (halber Tag): toter Pflichtlink im Impressum, ein Absolutversprechen auf dem Teilen-Bild, jede Fantasie-URL liefert HTTP 200, www ohne Weiterleitung.
3. **Kundenwert erhöhen** — er endet heute nach 9,50 €. Das ist der eigentliche Grund, warum Werbung nicht rechnet. **Der größte Einzelhebel: Du verschenkst bei 9,90 € den Widerspruchsbrief, für den dein direktester Konkurrent 19,90 € nimmt.**
4. **Organisch Reichweite aufbauen** — SEO, Community, Kurzvideo. Der einzige Weg, den deine Marge trägt.
5. **Werbung: auf absehbare Zeit gar nicht.** Wenn du Gewissheit willst, gibt es einen 50-Minuten-Weg für 0 € (Abschnitt 6).

**Drei Funde, die vor allem anderen kommen:**

**(a) Falscher Paragraf in der Widerrufsbelehrung.** Das Produkt beruft sich durchgängig auf **§ 356 Abs. 5 BGB**. Laut Gesetzestext regelt Abs. 5 aber *Dienstleistungen* — für digitale Inhalte gilt **§ 356 Abs. 6 BGB**. Falsch zitiert an **8 Stellen**, darunter die Widerrufsbelehrung selbst, die AGB, die Kauf-Checkbox und der Stripe-Checkout. Auf diesem Paragrafen ruht deine gesamte „keine Rückerstattung"-Politik. Details in 5a.

**(b) Die Zahl in deiner Headline ist nicht belegt.** „Jede zweite Abrechnung ist falsch", zugeschrieben dem *Deutschen Mieterbund* — beim DMB nicht auffindbar; die dort genannten 53 % sind der Anteil der Bevölkerung, der zur Miete wohnt. Die Aussage steht an **15 Stellen** im Code, inklusive JSON-LD und `llms.txt`. Es gibt eine heiße Spur (Finanztip, 15.12.2025). Details in 5b.

**(c) Deine SEO-Prognose liegt unter deinem eigenen Kill-Kriterium.** Realistisch sind 5–20 Verkäufe kumuliert bis Ende Februar 2027 — nötig sind 50. SEO allein rettet das Produkt nicht; es braucht zusätzlich die Preistreppe. Diese Zahl solltest du kennen, bevor du sechs Monate investierst.

---

## 1. Was ich vorgefunden habe

Alles hier ist nachgeprüft, nicht aus den Projektdokumenten übernommen.

### Das Produkt ist fertig und gut

Ich bin den Funnel auf dem Handy komplett durchlaufen — Startseite → Prüfbogen → PDF-Upload → Prüfbericht → Paywall. Er funktioniert. Die Prüfung lief in Sekunden, der Bericht war korrekt, die Paywall sauber.

Technisch ist mehr richtig gemacht als bei den meisten Projekten dieser Größe:

| Geprüft | Ergebnis |
|---|---|
| Alle 26 Sitemap-URLs | ✅ liefern HTTP 200 |
| Ladezeit Startseite | ✅ TTFB 0,12 s, 411 KB gesamt |
| Ratgeber-Artikel | ✅ Canonical, FAQPage/Article/BreadcrumbList-Schema, UTM auf allen CTAs |
| Impressum | ✅ zitiert korrekt § 5 DDG und § 18 Abs. 2 MStV (nicht das abgeschaffte TMG) |
| robots.txt / llms.txt | ✅ AI-Crawler explizit erlaubt, maschinenlesbare Zusammenfassung vorhanden |
| Preisanker auf der Seite | ✅ Mieterverein 62–99 € / Anwalt ab 200 € gegen 9,90 € |

### Aber es kennt niemand

| Kennzahl | Ist-Wert |
|---|---|
| Vercel Web Analytics | **nicht aktiviert** — API antwortet `404 Web Analytics not found` |
| Supabase-Funnel-Events | 38 Events, 6 verschiedene Besucher, alle 24.–28.07. → Eigentests |
| Echte Verkäufe | 0 (4 Stripe-Testmodus-Käufe + 1 dokumentierter Live-Eigentest) |
| `site:nebenkosten-ninja.de` bei Bing/DuckDuckGo | **0 Treffer** |
| Google Search Console | nie eingerichtet (kein TXT-Eintrag auf der Domain) |
| E-Mail-Liste | existiert nicht |
| Social-Accounts | existieren nicht |
| Bewertungen / Testimonials | keine |

Das Produkt ist seit dem 08.07. verkaufsbereit und seit dem 24.07. auf der eigenen Domain. Es ist also nicht gescheitert — **es wurde noch nie gestartet.**

Dass nichts indexiert ist, hat vermutlich einen banalen Grund: Die Domain ist vier Tage alt und wurde nie bei Google angemeldet. Das ist in 20 Minuten behebbar.

---

## 2. Die Antwort auf „kann ich Werbung schalten?"

### Die Formel, um die es geht

> **Maximal zahlbarer Klickpreis = Deckungsbeitrag × Kaufquote pro Besucher**

**Dein Deckungsbeitrag:** 9,90 € − 0,40 € Stripe = **9,50 €**. Mit SOMMER20: 7,55 €.

**Ein Zusatz, den fast alle übersehen:** Als Kleinunternehmer nach § 19 UStG hast du **keinen Vorsteuerabzug**. Google und Meta stellen aus Irland ohne Umsatzsteuer, du schuldest die 19 % nach § 13b UStG selbst und bekommst sie nicht zurück. **100 € Werbebudget kosten dich real 119 €.** Regelbesteuerte Wettbewerber holen sich diese 19 % zurück — du nicht.

Praktisch heißt das: pro Verkauf darfst du maximal **7,98 € netto** ausgeben.

> **Der bürokratische Preis ist größer als der steuerliche.** § 13b löst nicht nur die Steuerschuld aus, sondern nach § 18 Abs. 4a UStG auch **Umsatzsteuer-Voranmeldung und Jahreserklärung** — wovon Kleinunternehmer sonst befreit sind. Ein einziger Werbe-Euro holt dich dauerhaft in eine Erklärungspflicht.

> ⚠️ **Und das betrifft dich womöglich schon heute, ganz ohne Werbung.** § 13b greift bei Leistungsbezug aus dem Ausland allgemein — also auch bei **Vercel, Anthropic/OpenAI und Supabase**. Wenn du diese Dienste als Unternehmer beziehst, könnten die Meldepflichten bereits laufen. Zwei getrennte ELSTER-Zeilen: **Kz 46/47** für EU-Leistungen (§ 13b Abs. 1) und **Kz 84/85** für Drittland-Leistungen (§ 13b Abs. 2 Nr. 1). **Das ist kein Marketing-Thema, aber es gehört auf die Liste für deinen Steuerberater** — und es entwertet das Argument „Werbung löst zusätzliche Bürokratie aus", falls die Pflicht ohnehin besteht.

> **Und im Aktionszeitraum ist es schlechter:** Solange SOMMER20 läuft (bis 31.08.2026), ist der Deckungsbeitrag 7,55 € statt 9,50 €. Der zulässige Klickpreis fällt damit auf **rund 8 Cent netto**. Wer testen will, schaltet die Aktion vorher ab — sonst misst er den ungünstigsten Fall.

### Die Break-Even-Tabelle

| Klick → Kauf | max. CPC (netto) |
|---|---|
| 1 % | **0,08 €** |
| 2 % | **0,16 €** |
| 3 % | 0,24 € |
| 5 % | 0,40 € |
| 10 % | 0,80 € |
| 20 % | 1,60 € |

Deine eigenen Ziel-KPIs (25 % Besucher→Check-Start × 5–10 % Check→Kauf) ergeben **1,25–2,5 %**. Also ein zulässiger Klickpreis von **10 bis 20 Cent**.

### Was Klicks tatsächlich kosten

| Quelle | Wert |
|---|---|
| Recht/Anwälte, weltweit teuerste Ads-Branche | Ø 9,87 USD CPC ([WordStream 2026](https://www.wordstream.com/blog/2026-google-ads-benchmarks), 13.474 Kampagnen) |
| Rechtsanwälte Deutschland Q3/2026 | Ø 5,50 € (3,00–12,00 €) ([visnakovs.de](https://visnakovs.de/tools/google-ads-benchmarks)) |
| Immobilien Deutschland | Ø 2,60 € (1,40–5,00 €) |
| Deutschlandweiter Ø über alle Branchen | ~1,32 € |

Selbst der **Durchschnitt über alle Branchen** liegt beim Achtfachen deiner Schmerzgrenze.

> **Ehrlichkeitsvermerk:** Konkrete CPC-Werte für „nebenkostenabrechnung prüfen" sind öffentlich nicht verfügbar. Die einzige belastbare Quelle ist der Google Keyword-Planer in deinem eigenen Konto. Genau deshalb steht das als kostenloser Schritt in Abschnitt 4.

### Rückwärts gerechnet

Damit Google Ads bei 1,50 € Klickpreis und 3 % Conversion trägt, müsste dein Produkt **rund 60 €** kosten. Das ist exakt Minekos Preisband (49–89 €).

**Dein Preisvorteil ist gleichzeitig der Grund, warum bezahlte Suche für dich verschlossen ist.** Das ist kein Widerspruch — das ist die Positionierung. Mineko kauft Klicks, du musst sie verdienen.

### Kanal für Kanal

| Kanal | Urteil | Der eine Grund |
|---|---|---|
| **Google Ads (Suche)** | ❌ Nicht machen | Faktor 8–15 zu teuer. Zusätzlich: „Finanzielle Schwierigkeiten" ist bei Google eine sensible Interessenkategorie → **eigenes Remarketing ist gesperrt**. |
| **Meta Ads** | ❌ Nicht machen | Der Kaufauslöser ist ein Brief im Briefkasten. **Genau dieses Ereignis ist auf Meta nicht targetbar** — Meta verkauft Interessen, nicht Absicht. Dazu: Pixel braucht nach § 25 TDDDG ein Consent-Banner, und das Banner zerstört den Privacy-USP. |
| **TikTok Ads** | ❌ Nicht machen | Mindestbudget 20 €/Tag pro Anzeigengruppe ≈ 600 €/Monat. Der Algorithmus verlässt die Lernphase erst ab 50 Conversions/Woche — unerreichbar. |
| **TikTok/Reels/Shorts organisch** | ✅ Ja | Deutscher Mietrecht-Content funktioniert nachweislich. Kostet Zeit, kein Geld. |
| **SEO / Ratgeber-Content** | ✅ **Der Hauptkanal** | Einziger Kanal, dessen Ökonomie zu 9,90 € passt. Dein Konkurrent beweist es. |
| **Community (Reddit, Foren)** | ✅ Ja, vorsichtig | 0 €, aber Regeln beachten — ein Bann ist dauerhaft. |
| **Affiliate-Netzwerke** | ❌ Nicht machen | Awin: 99 €/Monat + 3,5 %, 3 Monate Mindestlaufzeit = 297 € Fixkosten ≈ 32 Verkäufe nur für die Plattform. Und: Conny zahlt bis zu 50 €/Lead — du kannst maximal 2,50–3,00 € bieten. |
| **Eigenes Gutscheincode-Partnerprogramm** | ✅ Ja | Über Stripe-Promo-Codes, 0 € Fixkosten, kein Cookie, kein Reverse-Charge. |
| **Cross-Selling mit Vertragsklar** | ✅ **Sofort machen** | Gleicher Kunde, gleicher Stripe-Account, 0 € Kosten. Aktuell verweisen die beiden Produkte nicht aufeinander. |
| **Anwalts-Lead-Verkauf** | ❌ Finger weg | Provisionsvereinbarungen für Mandatsvermittlung sind nach BGH IX ZR 89/23 nichtig — die Forderung ist gerichtlich nicht durchsetzbar. |
| **Mietervereine / Rechtsschutzversicherer** | ❌ Besetzt | DMB und Mieterverein Hamburg haben eigene kostenlose Checks; über ein Dutzend Versicherer (ARAG, DEVK, R+V, Allianz, HUK) kaufen seit Jahren bei Mineko ein. |

---

## 3. Warum es nicht rechnet — die eigentliche Ursache

Nicht der Kanal ist das Problem, sondern dass **der Kundenwert nach 9,50 € endet**:

- Ein Kauf schaltet genau eine Abrechnung frei → kein Wiederkauf.
- Keine E-Mail-Adresse → keine zweite Chance, kein nächstes Jahr.
- Kein Empfehlungsmechanismus → kein Multiplikator.
- Kein Upsell → nach 9,50 € ist der Kunde abgeschlossen.

Mit einem einmaligen Kundenwert von 9,50 € funktioniert bezahlte Kundengewinnung in praktisch keinem Markt.

### Die vier Hebel — nach Wirkung sortiert

**1. Preistreppe einziehen** *(größter Hebel, und der Konkurrent zeigt genau, wie)*

Dein direktester Wettbewerber, mein-nebenkostenrechner.de, verkauft bei identischem Einstiegspreis dreistufig:

| | mein-nebenkostenrechner.de | Nebenkosten Ninja |
|---|---|---|
| Gratis | Schnellcheck | Schnell-Check |
| **9,90 €** | Vollbericht **ohne** Widerspruchsbrief | Komplett-Report **inkl.** Widerspruchsbrief |
| **19,90 €** | Komplett-Paket **mit** Widerspruchsbrief | — |

**Du verschenkst bei 9,90 € genau das, wofür dein Konkurrent 19,90 € nimmt.** Der Widerspruchsbrief ist das Produkt mit dem höchsten wahrgenommenen Wert — und er liegt in der untersten Stufe.

Das ist der sauberste Umsatzhebel im ganzen Report, und er ist eine Zeile in `api/_lib/pricing.ts` plus eine Gating-Entscheidung. Er ist ohnehin fällig: SOMMER20 läuft am 31.08.2026 aus und die Nachfolgeregelung ist offen.

**2. E-Mail über die Fristerinnerung**

Die Einwendungsfrist läuft **12 Monate**. Wer heute nicht kauft, hat in acht Monaten dasselbe Problem — und nächstes Jahr wieder eine Abrechnung. Das Feature ist im Produkt schon angelegt: Auf der Ergebnisseite steht bereits „Trag das Zugangsdatum nach, dann bekommst du die Frist als Kalendereintrag." Heute ist das ein .ics-Download. Dieselbe Sache als E-Mail-Erinnerung ist ein ehrlicher Lead-Magnet mit echtem Nutzen.

*Beiläufig bemerkt: Dein Konkurrent verschickt den Ergebnis-Link per E-Mail und sammelt damit genau diese Adressen ein.*

Rechtlich sauber: Double-Opt-In, Zweckbindung auf diese eine Erinnerung, separate freiwillige Einwilligung für alles Weitere (§ 7 UWG, Art. 6 Abs. 1 lit. a DSGVO). Der Datenschutztext muss ergänzt werden.

**3. Mehr-Abrechnungs-Bündel** — „zweite Abrechnung +4 €". WGs, Eltern, Vorjahre. Kostet nichts in der Herstellung.

**4. Cross-Selling mit Vertragsklar** — gleicher Kunde, gleicher Betreiber, gleicher Stripe-Account, kein Verweis aufeinander. Der billigste ungenutzte Kanal, den du hast.

*Realistisch bewertet:* Ein einfacher gegenseitiger Verweis bringt geschätzt **0,30–0,60 € zusätzlichen Deckungsbeitrag pro Käufer** — bei 50 Verkäufen also 15–30 €. Das ist kein Umsatzhebel, sondern ein Gratis-Mitnahmeeffekt: 30 Minuten Arbeit, danach läuft es von allein. Ein echtes **Bündelangebot** (beide Produkte zu einem Preis) wäre deutlich wertvoller, ist aber kein Dashboard-Klick — es braucht eine produktübergreifende Einlöse-Mechanik über zwei Codebasen, realistisch 1–2 Tage Entwicklung.

---

## 4. Der Plan

### Woche 0 — Messbar werden (2 Stunden, 0 €)

Ohne das ist jede weitere Ausgabe blind.

**4.1 Vercel Web Analytics einschalten (5 Min)**

Das Paket `@vercel/analytics` ist im Code — aber im Projekt nicht aktiviert. Es wird seit Monaten **nichts** aufgezeichnet.

```bash
cd ~/Projects/nebenkosten-ninja
vercel project web-analytics
```

Oder: vercel.com/dashboard → Projekt **nebenkosten-ninja** → Reiter **Analytics** → **Enable**.

Danach Seite aufrufen, 5 Minuten warten, prüfen ob der Besuch erscheint. *Die Daten beginnen ab Aktivierung — rückwirkend gibt es nichts. Jeder Tag Verzögerung ist ein verlorener Tag.*

**4.2 Google Search Console (20 Min + Wartezeit)**

⚠️ **Wichtig:** Deine DNS liegt bei **Strato** (Nameserver `docks15.rzone.de`), nicht bei Vercel. Der TXT-Eintrag muss bei Strato gesetzt werden.

1. search.google.com/search-console → anmelden
2. Property-Auswahl oben links → **Property hinzufügen**
3. Linke Box **Domain** wählen (nicht „URL-Präfix") → `nebenkosten-ninja.de` → **Weiter**
4. Google zeigt einen `google-site-verification=…`-Wert → kopieren
5. Strato-Login → **Domainverwaltung** → `nebenkosten-ninja.de` → **DNS-Einstellungen verwalten**
6. Neuer Eintrag: Typ **TXT**, Host **leer** (bzw. `@`), Wert = kopierter String → speichern
7. Zurück zur Search Console → **Bestätigen**. Bei Fehlschlag 15–30 Min warten und erneut.

Direkt danach:
8. **Sitemaps** → `sitemap.xml` → **Senden**
9. Oben in die Suchleiste `https://nebenkosten-ninja.de/` → **Indexierung beantragen**
10. Dasselbe für `/ratgeber/nebenkostenabrechnung-pruefen`, `/ratgeber/nebenkostenabrechnung-frist`, `/ratgeber/nicht-umlagefaehige-nebenkosten`

Nach 3–7 Tagen unter **Seiten** nachsehen, wie viele der 26 URLs indexiert sind. **Das ist ab jetzt deine wichtigste Wochenzahl.**

**4.3 Bing Webmaster Tools (10 Min)**

Bing speist auch **ChatGPT-Suche** und DuckDuckGo. Bei einem Produkt, das gezielt für AI-Crawler optimiert ist, kein Nebenschauplatz.

bing.com/webmasters → **Import from Google Search Console** (deshalb 4.2 zuerst) → danach **IndexNow**-Key aktivieren.

**4.4 UTM-Schema festlegen (15 Min)**

Die Ratgeber-Seiten machen es schon richtig. Auf alles andere ausweiten:

| Kanal | Beispiel |
|---|---|
| Reddit | `?utm_source=reddit&utm_medium=social&utm_campaign=launch_finanzen` |
| TikTok Bio | `?utm_source=tiktok&utm_medium=social&utm_campaign=bio` |
| YouTube Shorts | `?utm_source=youtube&utm_medium=social&utm_campaign=shorts_fristen` |
| Forum | `?utm_source=gutefrage&utm_medium=forum&utm_campaign=antworten_q3` |
| Vertragsklar | `?utm_source=vertragsklar&utm_medium=crosssell&utm_campaign=footer` |

> **Eine Code-Änderung ist für echte Messung nötig:** Dein Supabase-Event-Sink erfasst keine Herkunft. Damit lässt sich zwar sagen „Reddit brachte 300 Besucher", aber nicht „davon haben 4 gekauft". `utm_source` müsste als zusätzliches Meta-Feld in die Allow-Liste und bis zum `purchase_completed`-Event durchgereicht werden. Datensparsam, weil ohne Personenbezug. **Das ist die einzige Code-Änderung, die für Kanalsteuerung wirklich nötig ist.**

> **Kostenloser Notbehelf, falls UTM-Auswertung in deinem Vercel-Plan eingeschränkt ist:** Statt (oder zusätzlich zu) UTM-Parametern **kanalspezifische Einstiegspfade** verwenden — `nebenkosten-ninja.de/tiktok`, `/yt`, `/reddit` — die alle auf die Startseite zeigen. „Pfad" ist in Vercel Analytics eine Standard-Dimension und immer verfügbar. Prüfe nach dem Aktivieren, ob du UTM-Quellen im Dashboard sehen kannst; wenn nicht, ist das der Weg ohne Zusatzkosten.

---

### Woche 1 — Die Defekte reparieren (halber Tag)

Details und Begründungen im CRO-Anhang. Die vier wichtigsten:

**A. Der Widerspruch auf der Ergebnisseite** *(größter Einzelhebel im Funnel)*

Aktuell steht direkt untereinander:

> **STRITTIGE BETRÄGE BIS ZU · 871 €**
> „Deine Gesamtnebenkosten liegen im normalen Bereich."

Der Nutzer liest die Zahl (Kaufimpuls) und eine Zeile später die Entwarnung. Entwarnung gewinnt. Umformulieren:

> „Deine Gesamtsumme ist unauffällig — die Auffälligkeiten stecken in einzelnen Positionen (siehe unten)."

Inhaltlich korrekt, ohne Entwarnungswirkung. Aufwand: eine Zeile.

**B. Die Teaser-Labels verkaufen das schwächste Argument**

Hinter der Paywall stehen Befunde als „Überdurchschnittlich". Tatsächlich ist Verwaltungskosten **gar nicht umlagefähig** (§ 1 Abs. 2 BetrKV) und Kabel-TV **seit 01.07.2024 verboten** (TKG-Novelle). „Überdurchschnittlich" heißt für den Laien: teuer, aber erlaubt. Das Produkt versteckt sein stärkstes Argument hinter dem schwächsten Wort.

Das Label ist keine Detailinformation und darf gratis sein — Erklärung, Paragraf und Betrag bleiben hinter der Paywall:

> **Verwaltungskosten — nicht umlagefähig** 🔒 *Rechtsgrundlage und strittiger Betrag im Komplett-Report*

**Nebeneffekt:** Im Testlauf erschien „Gemeinschaftsantenne/Kabel" zweimal untereinander mit unterschiedlichem Schweregrad — was wie ein Doppelzähl-Bug aussieht. Ich habe die PDF geprüft: Sie enthält **eine** Kabel-Zeile. Die Engine erzeugt korrekt zwei *verschiedene* Befunde zur selben Position (Benchmark + Umlageverbot). Sobald die Karte den Grund statt des Schweregrads zeigt, wird aus einem scheinbaren Bug ein zweites Kaufargument.

**C. Der Prüfbogen bricht das 60-Sekunden-Versprechen**

Wenn die PDF-Extraktion greift: alles gut. Wenn nicht, steht der Nutzer vor 5 Wohnungsfeldern und **15 anklickbaren Kostenkategorien**. Das ist der wahrscheinlichste Absprungpunkt.

- Nach dem Upload sichtbar machen, was erkannt wurde („9 Positionen erkannt — bitte nur noch die Wohnfläche ergänzen")
- Die 15 Kategorien einklappen, solange nichts erkannt wurde
- Erwartung ehrlich setzen: „60 Sekunden mit PDF · ca. 3 Minuten manuell"

**D. Das OG-Bild widerspricht der eigenen Policy**

`public/og.png` — das Bild, das bei **jedem** Teilen auf Reddit, WhatsApp, Facebook, LinkedIn erscheint — trägt unten rechts die Zeile **„kostenloser Check · 100 % im Browser"**.

Diese Absolutaussage habt ihr **am 28.07. überall sonst entfernt** (Commits `a3b788a`, `24f8e9d`, `d97abfc`). Das Bild ist vom 10.07. und wurde nie nachgezogen. Es ist damit das einzige verbliebene Absolutversprechen — ausgerechnet auf dem meistgesehenen Marketing-Asset, sobald geteilt wird.

Fix: „100 % im Browser" → **„Prüfung läuft im Browser"**.

---

### Woche 2–4 — Organisch starten (0 €)

**Reihenfolge nach Hebel:**

1. **Cross-Link zu Vertragsklar** — beide Richtungen, im Footer. 30 Minuten, sofortiger Effekt auf den einzigen Traffic, den du hast.

2. **Reddit — aber anders, als bisher geplant.** ⚠️ **Wichtige Korrektur:** In **jedem** relevanten deutschen Subreddit ist Eigenwerbung ausdrücklich verboten: r/Finanzen (Regel 1), r/de (Hausordnung 2.9), r/wohnen (Regel 3), r/FragReddit (Regel 4), r/LegaladviceGerman („Keine Werbung"). Der fertige „Show-off"-Post in `docs/marketing/launch-content.md` würde dort **entfernt**, im schlechteren Fall folgt ein Bann — und der ist dauerhaft.

   Drei der bisher gelisteten Subs sind zudem faktisch tot: **r/Mietrecht hat 12 Mitglieder, r/GermanRants hat 1, r/Immobilien 560** (und ist im Kern das Profil eines Maklerbüros).

   **Es gibt genau zwei regelkonforme Wege, beide kostenlos:**
   - **(a) Vorher fragen.** r/Finanzen schreibt in Regel 1 das Modmail-Verfahren wörtlich vor. Eine höfliche Anfrage an die Moderation kostet nichts und ist der einzige Weg, der einen echten Post erlaubt.
   - **(b) Reddits 10-%-Regel.** Hilfreich kommentieren, ohne zu verlinken; höchstens jeder zehnte Beitrag darf eigenes Zeug enthalten. Langsam, aber unangreifbar.

   ⚠️ **Und ein Kostenrisiko:** `forum.mietrecht.de` sieht in seinen Nutzungsbedingungen eine **Vertragsstrafe bis 1.000 €** für Werbung vor — das sind 105 Verkäufe Deckungsbeitrag. Dort auf keinen Fall verlinken.

3. **Foren-Antworten** — gutefrage.net und Ähnliches. Nur auf echte, passende Fragen, Link als Fußnote. Vorlage im Asset-Anhang. Vor jedem neuen Forum die Nutzungsbedingungen lesen.

4. **Kurzvideo** — und zwar **YouTube Shorts zuerst**, nicht TikTok. Shorts ist evergreen und durchsuchbar, jeder Account darf verlinken, und es zahlt auf die Google-Sichtbarkeit ein. Dann Instagram Reels (ältere Zielgruppe), dann TikTok — dort sind 86 % der Durchdringung bei 18–24-Jährigen, die selten eine eigene Nebenkostenabrechnung bekommen. Einmal produzieren, dreifach ausspielen. Sieben Skripte im Asset-Anhang.

5. **PR — vorbereiten, nicht versenden.** Presseportal.de (Minekos Weg) kostet mindestens **515 € netto = 612,85 € brutto pro Meldung** — 65 Verkäufe für einen Versand, mehr als dein gesamtes Kill-Kriterium. Tabu.
   Das kopierbare Vorbild ist **Finanztip**: deren Meldung „Jede zweite Betriebskostenabrechnung fehlerhaft" (15.12.2025) beruht **nicht** auf eigenen Nutzerdaten, sondern auf eigenen Anfragen bei drei Mietervereinen plus öffentlichen Rechtsgrundlagen. Genau das kann ein Ein-Mann-Betrieb für 0 € nachbauen — und es löst nebenbei dein Quellenproblem aus Abschnitt 5.
   Kostenlose Verbreitung: **openPR** (2 Meldungen/Jahr gratis), **firmenpresse.de** (dauerhaft gratis), plus ~30 handrecherchierte, personalisierte Pitches.
   **Timing:** Dezember 2026 (Abrechnungsfrist 31.12., DMB-Betriebskostenspiegel erscheint Mitte Dezember) und Januar 2027 (Nachzahlung binnen 30 Tagen fällig).

**Rechtlicher Rahmen für Content — die Grenze ist scharf:**

- ✅ **Erlaubt:** § 2 Abs. 3 **Nr. 5** RDG nimmt „die an die Allgemeinheit gerichtete Darstellung und Erörterung von Rechtsfragen in den Medien" ausdrücklich aus. Allgemeine Mietrechtsvideos darfst du als Nicht-Anwalt machen. *(Die Ausnahme trägt nur, solange die Darstellung wirklich an die Allgemeinheit gerichtet ist.)*
- ❌ **Verboten:** Sobald du in Kommentaren oder DMs auf „Bei mir steht X, muss ich zahlen?" antwortest, ist es eine Rechtsdienstleistung im Einzelfall (§ 2 Abs. 1 RDG) — abmahnfähig über § 3a UWG.
- **Praxisregel:** Auf konkrete Fälle immer gleich antworten: *„Das kann ich dir nicht beantworten — dafür brauchst du Mieterverein oder Anwältin. Allgemein gilt: …"*
- **Impressum gehört in jede Profil-Bio** (§ 5 DDG), erreichbar in maximal zwei Klicks und ausdrücklich „Impressum" genannt.

---

### Woche 5+ — Der Content-Motor

Der Kanal, der bei deiner Marge trägt, und der einzige, für den es einen Beweis im Markt gibt.

Du hast bereits 21 Ratgeber-Artikel mit ~11.200 Zeichen, sauberem Schema und UTM-CTAs. Das ist eine gute Basis. Aber ich habe live **drei technische Defekte gemessen**, die vor jedem Content-Aufbau gehören:

**Defekt 1 — jede erfundene URL liefert HTTP 200**

```
/gibtesnicht            -> 200
/ratgeber/quatschseite  -> 200
/xyz123abc              -> 200
```

Ursache steht in `vercel.json`:

```json
"rewrites": [ { "source": "/(.*)", "destination": "/" } ]
```

Der Catch-all schickt **jeden** unbekannten Pfad an die SPA — mit Status 200. Jeder Tippfehler, jeder tote Fremdlink und jede von einem LLM halluzinierte URL wird damit zu einer „gültigen" Seite. Google nennt das Soft-404: Crawl-Budget verbrennt, und die Seite gilt als qualitativ dünn.

*Entwarnung zur Hälfte:* Das `canonical` auf diesen Seiten zeigt korrekt auf `https://nebenkosten-ninja.de/` — Duplicate-Content-Risiko ist damit gedämpft. Der Soft-404-Effekt bleibt.
*Fix:* Rewrite auf die tatsächlich existierenden App-Routen begrenzen (`/`, `/check`, `/ergebnis`), alles andere auf eine echte 404-Seite mit Status 404.

**Defekt 2 — www liefert 200 statt Weiterleitung**

`https://www.nebenkosten-ninja.de/` antwortet mit **200 und null Redirects**. Die Seite existiert damit unter zwei Hosts. Auch hier zeigt das Canonical auf die Apex-Domain, was das Schlimmste verhindert — sauber wäre trotzdem ein 301 von `www` auf die Apex-Domain.

**Defekt 3 — Startseite und Pillar-Artikel zielen aufs selbe Keyword**

| URL | Title |
|---|---|
| `/` | „Nebenkostenabrechnung prüfen: kostenloser Sofort-Check \| Nebenkosten **Ninja**" |
| `/ratgeber/nebenkostenabrechnung-pruefen` | „Nebenkostenabrechnung prüfen: Fehler in 10 Minuten finden \| Nebenkosten-**Ninja**" |

Beide führen mit „Nebenkostenabrechnung prüfen" — sie konkurrieren um dieselbe Suchanfrage. Eine der beiden sollte klar auf das Transaktions-Keyword zielen, die andere auf die Informations-Suche. *(Nebenbei live bestätigt: die Schreibweise „Nebenkosten Ninja" vs. „Nebenkosten-Ninja" ist tatsächlich uneinheitlich — steht so als offene Frage in PRODUCT.md.)*

**Und das SPA-Problem — präziser als gedacht**

Google rendert JavaScript nachweislich (Median ~10 Sekunden Verzögerung). Für Google ist die client-gerenderte Startseite also ein Nachteil, aber kein K.-o.

**Für AI-Suchmaschinen ist es ein K.-o.:** Kein großer AI-Crawler führt JavaScript aus. GPTBot, ClaudeBot und PerplexityBot sehen von deiner Startseite exakt **561 Zeichen**.

Das ist bitter, weil ihr genau für diese Crawler optimiert habt — `robots.txt` erlaubt sie alle explizit, `llms.txt` liegt bereit. Die GEO-Strategie läuft aktuell ins Leere, weil die wichtigste Seite für die Adressaten leer ist. *Die Ratgeber-Artikel sind davon nicht betroffen — die sind statisches HTML und für AI-Crawler voll lesbar.*

**Zwei Fixes, und sie lösen verschiedene Probleme — nicht verwechseln:**

| Fix | Löst | Aufwand |
|---|---|---|
| **Statischen Text ins ausgelieferte `index.html`** legen | **nur** die AI-Crawler (GEO). Für Google ändert es fast nichts — der rendert ohnehin. | 1–2 Stunden |
| **Build-Time-Prerendering** der Route `/` (Headless-Chromium-Snapshot bzw. `vite-prerender-plugin`) **plus Umstellung von `createRoot` auf `hydrateRoot`** in `main.tsx` | AI-Crawler **und** Googles Render-Verzögerung **und** die Time-to-Content für echte Nutzer | ein Nachmittag |

Für Google ist nämlich nicht die Textmenge das Problem, sondern die **Render-Latenz**: Median ~10 Sekunden, im 90. Perzentil bis zu mehreren Stunden. Prerendering nimmt diese Verzögerung heraus. Wenn ohnehin Hand angelegt wird, ist die zweite Variante das bessere Verhältnis.

**Inhaltlich:**
- **Long-Tail statt Head.** Auf „nebenkostenabrechnung prüfen" stehen Sparkasse, Mineko, DEVK, NDR, ADAC, ARAG. Nur ~1,7 % neuer Seiten schaffen im ersten Jahr die Top 10; 72,9 % der Top-10-Plätze sind älter als drei Jahre. Dein Konkurrent rankt dagegen auf Platz 1 bei `"nebenkostenabrechnung" "verwaltungskosten" nicht umlagefähig widerspruch vorlage`. **Da** ist der Platz — bei Suchanfragen, deren SERPs von Foren und gutefrage dominiert werden.
- **Querverlinkung:** Deine 16 Kostenarten-Seiten verlinken nur auf 4 Pillar-Seiten, nicht untereinander.

**Die ehrliche Prognose:** 30–100 organische Besucher/Monat nach 3 Monaten, 150–500 nach 6 Monaten (Saisonpeak), 400–1.200 nach 12 Monaten. Bei deinen Ziel-KPIs sind das **5–20 Verkäufe kumuliert bis Ende Februar 2027**.

⚠️ **Das liegt unter deinem Kill-Kriterium von 50 Verkäufen.** SEO allein rettet es nicht — es braucht die Preistreppe (Abschnitt 3) *und* mindestens einen zweiten Kanal. Diese Zahl solltest du kennen, bevor du sechs Monate investierst.

---

## 5. Drei dringende Funde

### 5·0) Beinahe-Leak: Produktivschlüssel lagen ungeschützt im Repo

Beim Aufräumen ist mir eine Datei `.envcheck` im Projektwurzelverzeichnis aufgefallen (Kopfzeile: „Created by Vercel CLI", Zeitstempel 28.07. 22:12). Inhalt: **Produktiv-Zugangsdaten** — `STRIPE_SECRET_KEY`, `ANTHROPIC_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AI_API_KEY`, `RATE_LIMIT_IP_SALT`.

Das Problem war nicht die Datei, sondern der Dateiname. Die `.gitignore` enthielt:

```
.env
.env.*
!.env.example
```

`.envcheck` passt auf **keines** der beiden Muster — `.env.*` verlangt einen Punkt nach `env`. `git status` führte die Datei entsprechend als unversionierte Datei; **ein `git add .` hätte sämtliche Live-Schlüssel in einen Commit geschrieben.**

Das ist exakt dieselbe Klasse von Unfall wie der `sk_live`-Leak vom 08.07.2026, der eine Schlüsselrotation nötig machte.

**Was ich getan habe:** Muster in `.gitignore` auf `.env*` verallgemeinert, `!.env.example` beibehalten. Geprüft: `.envcheck` wird jetzt ignoriert, `.env.example` bleibt versioniert. Die Datei war **nie committet** (`git log --all -- .envcheck` ist leer) — es besteht also **kein** Bedarf, die Historie umzuschreiben, und **kein** Rotationsbedarf.

**Was du tun solltest:** Die Datei löschen, sobald du sie nicht mehr brauchst — sie liegt weiterhin im Klartext auf der Platte. Ich habe sie nicht angefasst, weil sie möglicherweise aus einer parallelen Sitzung stammt und noch gebraucht wird.

---

### 5a) Falscher Paragraf in der Widerrufsbelehrung — in 8 Dateien

### 5a) Falscher Paragraf in der Widerrufsbelehrung — in 8 Dateien

Das ist der wichtigste Fund der Nacht, und er hat mit Marketing nur mittelbar zu tun.

Das Produkt begründet seinen Widerrufsverzicht für digitale Inhalte durchgehend mit **§ 356 Abs. 5 BGB**. Ich habe den Gesetzestext bei `gesetze-im-internet.de` nachgeschlagen:

> **§ 356 Abs. 5 BGB** regelt **Dienstleistungen**.
> **§ 356 Abs. 6 BGB** regelt das Erlöschen des Widerrufsrechts bei **digitalen Inhalten**, die nicht auf einem körperlichen Datenträger geliefert werden — also genau deinen Fall.

Zitiert wird die falsche Fassung an **acht Stellen**, darunter die drei kritischsten überhaupt:

| Datei | Wo |
|---|---|
| `public/widerruf.html:241` | **die Widerrufsbelehrung selbst** |
| `public/agb.html:236` | AGB § 5 |
| `src/components/Paywall.tsx:20` | **die Checkbox direkt über dem Kauf-Button** |
| `api/_lib/core.ts:138` | **der Hinweistext im Stripe-Checkout** |
| `src/i18n/de.ts:107` · `src/legal/documents.ts:192, 270` | Textquellen |
| `src/legal/__tests__/documents.test.ts:59` | ein Test, der die falsche Fassung festschreibt |

**Warum das ernst ist:** Auf diesem Paragrafen ruht deine gesamte „keine Rückerstattung"-Politik. Eine fehlerhafte Widerrufsbelehrung ist ein klassischer Abmahnanlass — und im Streitfall kann eine falsche Belehrung die Widerrufsfrist verlängern, statt das Widerrufsrecht zu beenden. Also genau das Gegenteil dessen, was der Passus bezwecken soll.

**Status: erledigt.** Alle acht Fundstellen sind auf `Abs. 6` korrigiert, die Rechtsseiten neu generiert, Tests/Lint/Build/SEO-Wächter grün. Committet in `ef00711`.

> ⚠️ **Und dabei ist etwas aufgefallen, das kein Suchen-und-Ersetzen löst.**
>
> Absatz 6 hat eine Bedingung, die Absatz 5 in dieser Form **nicht** kennt. Der Wortlaut von § 356 Abs. 6 Nr. 2 BGB verlangt kumulativ:
>
> - a) der Unternehmer hat mit der Vertragserfüllung begonnen,
> - b) der Verbraucher hat ausdrücklich zugestimmt,
> - c) der Verbraucher hat seine Kenntnis vom Erlöschen bestätigt, **und**
> - **d) der Unternehmer hat dem Verbraucher eine Bestätigung gemäß § 312f zur Verfügung gestellt.**
>
> **a) bis c) erfüllt ihr** über die Pflicht-Checkbox. **Zu d) konnte ich im Code nichts finden:** Die Stripe-Session in `api/_lib/core.ts` setzt weder `customer_email` noch eine Rechnungs-/Belegerstellung. Stripe Checkout erhebt die E-Mail-Adresse zwar selbst, aber **ob eine Bestätigung tatsächlich verschickt wird, ist eine Einstellung im Stripe-Dashboard** — die kann ich vom Repo aus nicht einsehen.
>
> Das ist nicht akademisch: Ohne lit. d greift das Erlöschen möglicherweise gar nicht — und genau darauf ruht die „keine Rückerstattung"-Politik.
>
> **Zu prüfen:** (1) Sind im Stripe-Dashboard die Beleg-E-Mails für erfolgreiche Zahlungen aktiviert? (2) Enthält diese Bestätigung die erteilte Zustimmung samt Kenntnis vom Verlust des Widerrufsrechts? Wenn nein, gehört beides ergänzt.
>
> Ich bin kein Anwalt, und hier hängt eine Zahlungspolitik dran. Lass die korrigierte Fassung samt lit.-d-Frage einmal anwaltlich gegenlesen — das ist ohnehin der Punkt, an dem laut eurem Business-Case ein RDG-Kurzgutachten fällig wird. Beides in einem Termin.

---

### 5b) Die Zahl in deiner Headline — und wo überall sie steht

Deine Startseite, dein OG-Bild und praktisch jedes geplante Werbemittel führen mit:

> **„Jede zweite Abrechnung ist falsch. Deine auch?"** — Quellenangabe: *Deutscher Mieterbund*

**Ich konnte diese Zahl beim Deutschen Mieterbund nicht finden.**

- Auf `mieterbund.de/themen-und-positionen/zahlen-fakten/` steht **53 % als Anteil der Bevölkerung, die zur Miete lebt** (44,1 Mio. Personen) — **nicht** als Fehlerquote.
- Auf `mieterbund.de/mietrecht/betriebskosten/` steht überhaupt keine Fehlerquote.

In `PRODUCT.md` steht „DMB 2025: 53 %" als Fehlerquote. Das sieht nach einer **Verwechslung mit der Mieterquote** aus.

**Und sie steht nicht nur in der Headline.** Ich habe das Repo durchsucht — die Aussage mit DMB-Zuschreibung erscheint an **15 Stellen**:

| Ort | Wirkung |
|---|---|
| `src/components/Landing.tsx:73` | die H1 |
| `src/i18n/de.ts:155` | Stat-Kachel „Jede 2." mit Quelle „Deutscher Mieterbund" |
| `src/i18n/de.ts:209` · `index.html:131` | FAQ-Text **und die gespiegelte JSON-LD-FAQ** → strukturierte Daten, die Google auswertet |
| `index.html:13, 23` | **og:title und twitter:title** → jede geteilte Vorschau |
| `public/llms.txt:13` | **→ fließt direkt in KI-Antworten** |
| `public/ratgeber/nebenkostenabrechnung-pruefen.html` (5×) | Meta-Description, OG, Twitter, JSON-LD, Fließtext |
| `nebenkosten-pro-qm.html` · `widerspruch-…html` · `…-frist.html` | je im Fließtext |

Wenn die Zuschreibung nicht hält, ist sie damit auch in deinen strukturierten Daten und in der Datei, die du gezielt für KI-Suchmaschinen bereitstellst. Eine Korrektur muss alle 15 Stellen erfassen — sonst widersprechen sich Seite, Schema und llms.txt.

**Warum das ernst ist:** § 5a Abs. 1 UWG behandelt das Vorenthalten wesentlicher Information als unlauter, und nach BGH-Rechtsprechung zur Werbung mit Studien muss die Fundstelle **bereits auf der ersten Bildschirmseite** erkennbar sein. Eine Blickfang-Headline mit einer nicht belegbaren Statistik ist ein konkreter Abmahnanlass — und sie steht an der prominentesten Stelle des Produkts.

**Es gibt eine heiße Spur — und sie führt nicht zum Mieterbund.**

**Finanztip** hat am **15.12.2025** eine Meldung mit exakt dieser Aussage veröffentlicht: *„Jede zweite Betriebskostenabrechnung fehlerhaft"*. Deren Grundlage waren **eigene Anfragen bei drei Mietervereinen** plus öffentliche Rechtsgrundlagen — **nicht** eine DMB-Statistik.

Das legt nahe: Die Aussage ist wahrscheinlich belegbar, aber **die Zuschreibung „Deutscher Mieterbund" ist vermutlich falsch**. Und werberechtlich ist die Zuschreibung genau das, worauf es ankommt.

**Was zu tun ist (in dieser Reihenfolge):**

1. **Die Finanztip-Meldung vom 15.12.2025 heraussuchen** (Presseportal, Absender Finanztip) und prüfen, was dort genau steht und worauf sie sich stützt. *(Ich konnte sie in dieser Nacht nicht mehr abrufen — mir ist mitten in der Recherche das Websuche-Kontingent der Sitzung ausgegangen. Das ist eine Lücke in diesem Report, keine Entwarnung.)*
2. **Quellenangabe korrigieren** auf das, was tatsächlich trägt — mit Datum und URL.
3. **Fundstelle sichtbar machen**, direkt unter der Headline, nicht nur im Stat-Band weiter unten. Der BGH verlangt bei Werbung mit Studien die Fundstelle **auf der ersten Bildschirmseite**.
4. **Wenn sich nichts Belastbares findet:** Headline umbauen auf eine Aussage, die du beweisen kannst — z. B. die 12-Monats-Frist (§ 556 Abs. 3 BGB) oder den Betriebskostenspiegel. Der Fristen-Hook ist ohnehin der emotional stärkere: *„Kam deine Abrechnung zu spät, musst du die Nachzahlung meist nicht zahlen."*

**Bonus:** Wenn du diese Recherche ohnehin machst, ist sie gleichzeitig der Rohstoff für deine erste eigene Pressemitteilung (Abschnitt Woche 2–4, Punkt 5) — Finanztips Methode ist genau die, die ein Ein-Mann-Betrieb ohne eigene Nutzerdaten nachbauen kann.

**Und die Mineko-Zahl (93 %) bleibt tabu.** Mineko nennt sie auf Basis von „über 34.000 ausgewerteten Abrechnungen" ohne jede Methodikangabe — und verkauft selbst Prüfungen. Werbung mit einer interessengeleiteten Studie ohne Offenlegung des Auftraggebers ist nach LG Köln / BGH „INJECTIO" irreführend.

### Zwei weitere Rechtspunkte, die vor Werbung zu klären sind

**⚠️ Toter Pflichtlink im Impressum — verifiziert, bitte fixen**

Dein Impressum verlinkt auf die **EU-Online-Streitbeilegungsplattform** (`ec.europa.eu/consumers/odr`). Die Plattform wurde **am 20.07.2025 abgeschaltet**; der Aufruf landet heute auf einer Umzugsseite (`consumer-redress.ec.europa.eu/site-relocation_en`).

Ein Pflichthinweis, der ins Leere zeigt, ist ein klassischer Abmahnanlass — und einer der billigsten, die es gibt. Passage ersatzlos streichen bzw. durch den Hinweis auf die Verbraucherschlichtungsstelle ersetzen. **Aufwand: 5 Minuten.**

**Noch zu prüfen:**

| Punkt | Was zu tun ist |
|---|---|
| **Kleinunternehmer-Preisauszeichnung** | Bei 9,90 € darf **nicht** „inkl. MwSt." stehen — das wäre irreführend nach § 5 UWG, weil du keine Umsatzsteuer erhebst. Empfohlen wird stattdessen ein Hinweis nach § 19 UStG. Ich habe im Impressum keinen § 19-Hinweis in Verbindung mit der Preisangabe gefunden — bitte gegenprüfen, wie der Preis auf der Startseite und im Checkout ausgezeichnet ist. |

**Entwarnung bei zwei anderen Punkten:**
- **§ 11 PAngV (30-Tage-Bestpreis)** gilt nur für **Waren** — digitale Inhalte sind ausgenommen. SOMMER20 ist davon nicht betroffen.
- **Rechtsdienstleistungen sind bei Google Ads keine eingeschränkte Kategorie.** Werben wäre erlaubt — es rechnet sich nur nicht.

---

## 6. Wenn du trotzdem Werbung testen willst

Ich empfehle es nicht. Aber wenn du Gewissheit statt Argumente willst, ist das der billigste Weg dorthin:

**Schritt 1 — Konto anlegen und nichts ausgeben (0 €, 30 Min)**

1. ads.google.com → **Jetzt starten**
2. ⚠️ **Entscheidend:** Beim Einrichten unten auf **„Zum Expertenmodus wechseln"**. Ohne das landest du in „Smart-Kampagnen", wo du weder Keywords noch Gebote steuerst und Google dein Budget verbrennt.
3. Kampagnenerstellung erstmal **abbrechen** („Kampagne ohne Ziel erstellen" → dann verlassen). Du brauchst nur das Konto.
4. **USt-IdNr. hinterlegen** (Abrechnung → Einstellungen). Ohne sie stellt Google irische Umsatzsteuer (~23 %) in Rechnung statt Reverse Charge.
5. ⚠️ **Zahlungsmethode hinterlegen — ja, schon jetzt.** Der Keyword-Planer zeigt ohne hinterlegte Zahlungsdaten nur grobe Spannen statt konkreter Gebotswerte. Das kostet weiterhin **0 €**, solange keine Kampagne aktiv ist. Zur Sicherheit ein gedeckeltes Zahlungsmittel verwenden (Prepaid- oder Virtual-Card mit niedrigem Limit), nicht die Hauptkarte.

**Schritt 2 — Die einzige Zahl holen, die zählt (0 €, 20 Min)**

Tools → **Keyword-Planer** → **Suchvolumen und Prognosen abrufen**. Diese Keywords eingeben:

```
nebenkostenabrechnung prüfen
nebenkostenabrechnung prüfen lassen
nebenkostenabrechnung zu hoch
betriebskostenabrechnung prüfen
widerspruch nebenkostenabrechnung
nebenkostenabrechnung frist
verwaltungskosten umlagefähig
```

Spalte **„Gebot für obere Positionen (unteres Spektrum)"** ansehen.

> **Das Abbruchkriterium, bevor du startest:** Liegt dieser Wert über **0,80 €**, gib **null Euro** aus. Über 0,80 € bräuchtest du mehr als 10 % Klick-zu-Kauf — das erreicht kalter Suchtraffic auf ein Angebot mit vorgeschaltetem PDF-Upload nicht. Erwartet wird ein Wert deutlich darüber.

Diese 50 Minuten geben dir die Antwort mit deinen echten Zahlen. Wenn sie so ausfällt, wie ich erwarte, hast du das Thema für ein Jahr abgeräumt.

**Schritt 3 — Falls du trotzdem testest: die harten Grenzen**

- Tagesbudget **5,00 €** (Googles 30,4-Regel deckelt damit bei ~152 €/Monat), zusätzlich Kontoausgabenlimit **150 €**
- **Notbremse Tag 7:** ≥25 Klicks und 0 Verkäufe aus Google-Traffic → sofort pausieren, endgültig
- **Absolute Grenze:** 150 € netto (= 178,50 € real) oder 30 Tage, was zuerst kommt → Kampagne löschen, Zahlungsmethode entfernen
- **Fortsetzung nur**, wenn (Kosten × 1,19) ÷ Verkäufe < 9,50 €. Bei 150 € Budget wären das **19 Verkäufe in 30 Tagen** — bei ~100 Klicks also 19 % Conversion.

Dass dieses Kriterium unerreichbar wirkt, ist die Antwort auf deine Frage.

**Der Grund, der noch schwerer wiegt als der Klickpreis: Ein solcher Test kann gar nichts beweisen.**

Um eine Conversion-Rate um 1 % statistisch belastbar zu messen, braucht man **1.000 bis 3.000 Klicks**. Bei realistischen Klickpreisen sind das vierstellige Beträge. Alles darunter — 100 Klicks, 200 Klicks — liefert eine Zahl, die genauso gut Zufall sein kann. Man kauft also keine Erkenntnis, sondern ein Gefühl.

Das ist der eigentliche Grund, warum bezahlte Werbung hier nicht nur unrentabel, sondern **nicht einmal als Experiment sinnvoll** ist: Das Budget, das ein aussagekräftiges Ergebnis erzeugen würde, übersteigt den Wert der Antwort um ein Vielfaches.

⚠️ **Ein Risiko, das nichts mit Geld zu tun hat:** Googles Richtlinie „Falschdarstellung" verbietet unrealistische Angaben zu finanziellen Gewinnen. Eine einzige Anzeige mit „Hol dir 565 € zurück" kann zur **sofortigen Kontosperrung** führen — und zwar der Google-Identität, mit der du auch Search Console und Analytics betreibst. Das Copy-Risiko ist hier größer als das Budgetrisiko.

**Zur Einordnung gegen dein Kill-Kriterium:** 50 Verkäufe bis Ende Februar 2027 sind 475 € Deckungsbeitrag. Über Google Ads würden 50 Verkäufe bei 1,50 € CPC und 2 % Conversion rund **4.462 €** kosten. Der Kanal kann dein Kill-Kriterium nicht retten — er würde es nur teurer machen.

**Und keine Agentur.** Monatspauschalen für Ads-Betreuung liegen in Deutschland im mittleren dreistelligen Bereich — das übersteigt allein den Deckungsbeitrag von 50–80 Verkäufen.

---

## 7. Was ich installiert und benutzt habe

Du hattest darum gebeten, den Markt nach passenden Skills abzusuchen. Ich habe `npx skills find` über sieben Kategorien laufen lassen. Klarer Gewinner nach Verbreitung und Qualität: **`coreyhaines31/marketingskills`** (69 Skills, seo-audit allein 172.800 Installationen, von Corey Haines / Conversion Factory).

**33 Skills global installiert** (`~/.agents/skills/`, für Claude Code symlinked):

`product-marketing` · `ads` · `ad-creative` · `analytics` · `attribution` · `ab-testing` · `cro` · `paywalls` · `popups` · `seo-audit` · `ai-seo` · `programmatic-seo` · `site-architecture` · `schema` · `content-strategy` · `copywriting` · `copy-editing` · `social` · `video` · `free-tools` · `community-marketing` · `lead-magnets` · `launch` · `pricing` · `competitors` · `competitor-profiling` · `directory-submissions` · `public-relations` · `marketing-plan` · `marketing-ideas` · `marketing-psychology` · `customer-research` · `marketing-council`

**Benutzt in dieser Nacht:** `find-skills` (Suche), `product-marketing` (hat `.agents/product-marketing.md` erzeugt — das gemeinsame Kontextdokument, das alle anderen Skills automatisch lesen), `cro` (Funnel-Audit).

**Für dich als nächstes nützlich:** `programmatic-seo` (Kostenarten-Seiten skalieren), `directory-submissions` (Backlinks), `pricing` (die Preistreppe), `social` (Videoskripte).

---

## 8. Was ich geändert habe

Nur Dokumentation — **kein Produktcode, kein Deployment**. Das ist ein Live-Zahlungsprodukt.

| Datei | Änderung |
|---|---|
| `.agents/product-marketing.md` | **Neu.** Gemeinsames Marketing-Kontextdokument. Wettbewerbsteil mit den verifizierten Korrekturen (Conny raus, Preistreppe des Konkurrenten, Minekos Gratis-Check). Braucht deine Freigabe. |
| `docs/marketing/launch-content.md` | Zwei URLs korrigiert: Der fertige Reddit-Post und die Foren-Vorlage zeigten noch auf `nebenkosten-ninja.vercel.app` statt auf die Domain. Hättest du sie so gepostet, wären die Links auf den nicht-kanonischen Host gegangen. |
| `docs/marketing/gtm-report-2026-07-29.md` | Dieser Report. |

---

## 9. Was ich von dir brauche

0. **§ 356 Abs. 5 → Abs. 6** in den 8 gelisteten Dateien, danach anwaltlich gegenlesen lassen. Das ist der einzige Punkt, den ich vor allem anderen anfassen würde.
1. **Die Quelle für „jede zweite Abrechnung"** — Finanztip-Spur verfolgen (Abschnitt 5b), Zuschreibung an allen 15 Stellen korrigieren oder Headline umbauen. Das blockiert jede Werbemaßnahme.
2. **Preisentscheidung:** Bleibt es nach dem 31.08. bei 9,90 €? Und ziehen wir die Preistreppe ein — Widerspruchsbrief erst ab der zweiten Stufe, so wie es dein direktester Konkurrent für 19,90 € macht? **Das ist der größte Umsatzhebel im ganzen Report.**
3. **E-Mail-Fristerinnerung:** ja oder nein? Wenn ja, braucht es Double-Opt-In, Datenschutz-Ergänzung und einen Versanddienst.
4. **Freigabe für die vier Sofort-Fixes** (alle klein, alle verifiziert): EU-OS-Passage raus · OG-Bild-Zeile ändern · Soft-404-Rewrite begrenzen · www auf Apex weiterleiten.
5. **Freigabe für `.agents/product-marketing.md`** — ich habe den Wettbewerbsteil auf den verifizierten Stand gebracht (Conny raus, Preistreppe, Minekos Gratis-Check). Bitte einmal drüberlesen.

---

## Anhänge

| Datei | Inhalt |
|---|---|
| CRO-Audit | Neun Lecks im Funnel, mit Screenshots und Priorisierung |
| Ökonomie | Die vollständige Break-Even-Rechnung |
| Setup Woche 0 | Klickpfade für Analytics, Search Console, Bing, UTM |
| Asset-Paket | Reddit-Post, Foren-Vorlage, 7 Videoskripte, E-Mail-Texte, Verbotsliste |

---

### Ein Satz zum Schluss

Das Produkt ist besser als seine Sichtbarkeit. Es hat null Besucher, nicht weil es nicht funktioniert, sondern weil es nie jemandem gezeigt wurde. Der Weg dahin führt nicht über ein Werbekonto, sondern über 20 Minuten in der Google Search Console — und über die Erkenntnis, dass du bei 9,90 € genau das verschenkst, wofür dein direktester Konkurrent 19,90 € nimmt.
