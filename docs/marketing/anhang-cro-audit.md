# CRO-Audit: nebenkosten-ninja.de (28.07.2026, live geprüft)

Methode: echter Durchlauf mit Playwright, Mobil-Viewport 390×844 (das ist der relevante Fall — Social- und Suchtraffic zu diesem Thema ist überwiegend mobil), Fixture `abrechnung-2024.pdf`. Screenshots im Scratchpad.

Funnel: `/` → `/check` (Prüfbogen) → `/ergebnis` (Prüfbericht + Paywall) → Stripe.

---

## Was gut ist (nicht anfassen)

1. **Headline.** „Jede zweite Abrechnung ist falsch. Deine auch?" — konkret, Frage aktiviert, Quelle steht weiter unten im Stat-Band. Stark.
2. **Beispiel-Prüfbericht über dem Fold.** Zeigt Ergebnisqualität, bevor irgendwer etwas hochlädt. Genau richtig für ein Produkt ohne Social Proof.
3. **Preisanker-Tabelle** (Mieterverein 62–99 € / Anwalt ab 200 € / Anwaltscheck 64–94 € vs. 9,90 €). Sitzt sowohl auf der Startseite als auch direkt unter der Paywall. Lehrbuchmäßig.
4. **Paragrafen an jedem Befund.** Ersetzt fehlende Social Proof durch Nachvollziehbarkeit — der einzig ehrliche Vertrauensersatz, den dieses Produkt gerade hat.
5. **Gating-Logik.** Größter Befund komplett gratis, Rest mit Schloss-Icon. Der Nutzer sieht die Qualität und weiß, was fehlt.
6. **Score + strittige Summe in Euro** statt abstrakter Bewertung.

---

## Leck 1 — Der Widerspruch auf der Ergebnisseite (höchster Hebel)

Direkt untereinander steht:

> **STRITTIGE BETRÄGE BIS ZU · 871 €**
> „Deine Gesamtnebenkosten liegen im normalen Bereich. (2.74 EUR/m²/Monat, Bundesdurchschnitt: 2.38)"

Das ist die teuerste Zeile der Seite. Der Nutzer liest „871 €" (Kaufimpuls) und eine Zeile später „normaler Bereich" (Entwarnung). Entwarnung gewinnt — sie ist die bequemere Information, und sie kommt zuletzt.

**Fix:** Die Gesamteinordnung gehört nicht neben die strittige Summe. Entweder nach unten zu den Positionen verschieben, oder umformulieren, sodass sie den Befund nicht entkräftet:

> „Deine Gesamtsumme ist unauffällig — die Auffälligkeiten stecken in einzelnen Positionen (siehe unten)."

Das ist inhaltlich korrekt (die Regel-Engine prüft Gesamtsumme und Einzelpositionen getrennt) und nimmt dem Satz die Entwarnungswirkung.

**Aufwand:** eine Copy-Zeile + Reihenfolge. **Erwarteter Effekt:** der größte Einzelhebel im ganzen Funnel.

---

## Leck 2 — Die Teaser-Labels verkaufen den schwächsten Grund

Hinter der Paywall stehen die Befunde mit diesen Labels:

| Position | aktuelles Label | tatsächlicher Rechtsgrund |
|---|---|---|
| Verwaltungskosten | „Deutlich überdurchschnittlich" | **gar nicht umlagefähig**, §1 Abs. 2 BetrKV |
| Gemeinschaftsantenne/Kabel | „Überdurchschnittlich" | **seit 01.07.2024 verboten**, TKG-Novelle |

„Überdurchschnittlich" heißt für den Laien: teuer, aber erlaubt. „Nicht umlagefähig" heißt: das darfst du komplett streichen. Das Produkt versteckt sein stärkstes Argument hinter dem schwächsten Wort.

**Fix:** Das *Label* (die Kategorie des Befunds) ist keine Detailinformation und darf gratis sein. Nur Erklärung, Rechtsgrundlage und Euro-Betrag bleiben hinter der Paywall:

> **Verwaltungskosten — nicht umlagefähig** 🔒 Rechtsgrundlage und strittiger Betrag im Komplett-Report

Das erhöht den wahrgenommenen Wert des Reports, statt ihn zu senken.

---

## Leck 3 — Zwei Befunde zur selben Position lesen sich wie ein Duplikat

Im Testlauf erschien **„Gemeinschaftsantenne/Kabel" zweimal** untereinander, einmal als „Überdurchschnittlich", einmal als „Deutlich überdurchschnittlich".

Ich habe die Fixture-PDF nachgeprüft: Sie enthält **genau eine** Kabel-Zeile (Kabelanschluss, 119,60 € Anteil). Es ist also kein Parser-Duplikat, sondern die Regel-Engine erzeugt korrekt **zwei verschiedene Befunde zu derselben Position** — vermutlich (a) Benchmark-Überschreitung und (b) das Kabel-TV-Umlageverbot seit 01.07.2024.

Inhaltlich richtig, in der Darstellung schädlich: Weil die Teaser-Karte nur Kategoriename + Schweregrad zeigt, sieht es für den Nutzer aus, als hätte das Tool dieselbe Zeile doppelt gezählt — bei einem Produkt, dessen einziges Verkaufsargument Genauigkeit ist, teuer.

**Das ist derselbe Fix wie Leck 2:** Sobald die Karte den *Grund* statt nur den Schweregrad zeigt, werden die beiden Befunde unterscheidbar und beide gewinnen an Kraft:

> **Gemeinschaftsantenne/Kabel — seit 01.07.2024 nicht mehr umlagefähig** 🔒
> **Gemeinschaftsantenne/Kabel — über dem Vergleichswert** 🔒

Aus einem scheinbaren Bug werden zwei Kaufargumente.

---

## Leck 4 — Das 60-Sekunden-Versprechen bricht am Prüfbogen

Die Startseite verspricht 60 Sekunden. Der Prüfbogen zeigt: PDF-Dropzone, dann **5 Wohnungsfelder** und **15 anklickbare Kostenkategorien** plus „Andere Position hinzufügen".

Wenn die PDF-Extraktion greift, ist das Versprechen gehalten. Wenn nicht — Scan, Foto, ungewöhnliches Layout — steht der Nutzer vor einem Formular, das nach zehn Minuten aussieht. Das ist der wahrscheinlichste Absprungpunkt im gesamten Funnel und der Grund, warum bezahlter Traffic hier besonders teuer würde.

**Fixes, nach Hebel:**
1. **Fortschritt zeigen.** Nach dem Upload sichtbar machen, was automatisch erkannt wurde („9 Positionen erkannt — bitte nur noch die Wohnfläche ergänzen"). Der Nutzer sieht, dass die Maschine gearbeitet hat, statt ein leeres Formular.
2. **Wohnfläche ist der einzige harte Pflichtwert** — das Feld nach oben, mit Erklärung warum („brauchen wir für den €/m²-Vergleich").
3. **Die 15 Kategorien einklappen**, solange nichts erkannt wurde. Sichtbar nur: „Positionen manuell eintragen ▸". Die Wand aus 15 Buttons ist der optische Abschreckungsmoment.
4. **Erwartung ehrlich setzen:** „60 Sekunden mit PDF · ca. 3 Minuten manuell". Ein gebrochenes Versprechen kostet mehr Vertrauen, als ein ehrliches kostet.

---

## Leck 5 — Kein einziger Weg, jemanden zu behalten

Es gibt **keine E-Mail-Erfassung, keinen Account, keine Wiederkehr-Mechanik**. Wer nicht sofort kauft, ist dauerhaft weg. Bei einem Saisongeschäft mit **12 Monaten Einwendungsfrist** ist das die teuerste strukturelle Lücke — und die einzige, die sich ohne Werbebudget schließen lässt.

Der Haken existiert bereits im Produkt und wird nicht genutzt: Auf der Ergebnisseite steht

> „Trag das Zugangsdatum deiner Abrechnung nach, dann berechnen wir deine Einwendungsfrist und du bekommst sie als Kalendereintrag."

Das ist ein **.ics-Download**. Derselbe Wert als E-Mail-Erinnerung wäre ein sauberer, ehrlicher Lead-Magnet:

> „Deine Einwendungsfrist endet am 14.03.2027. Soll ich dich 4 Wochen vorher erinnern? → E-Mail eintragen"

Das ist kein Newsletter-Trick, sondern echter Nutzen, thematisch passend, und er baut die einzige Asset-Klasse auf, die dem Projekt völlig fehlt: eine Liste von Menschen mit einem konkreten, terminierten Problem.

**Wichtig — rechtlich sauber machen:** Double-Opt-In, Zweckbindung („nur für diese eine Erinnerung"), getrennte, freiwillige Einwilligung, wenn zusätzlich Produktnews kommen sollen (§7 UWG, Art. 6 Abs. 1 lit. a DSGVO). Und der Datenschutz-Passus muss ergänzt werden — aktuell verspricht das Produkt, gar keine personenbezogenen Daten zu speichern.

---

## Leck 6 — Die Widerrufs-Checkbox sitzt an der teuersten Stelle

Unmittelbar über dem Kauf-Button:

> „Ich verlange ausdrücklich, dass ihr vor Ablauf der Widerrufsfrist mit der Bereitstellung beginnt. Mir ist bekannt, dass ich mit Beginn der Bereitstellung mein Widerrufsrecht verliere (§356 Abs. 5 BGB)."

Rechtlich richtig und nicht verhandelbar. Aber im Moment der Kaufentscheidung liest der Nutzer das Wort **„verliere"** — plus die Information, dass es keine Rückerstattung gibt. Das ist maximale Kaufangst an der maximal falschen Stelle.

**Was zulässig ist, ohne die Belehrung zu schwächen:** die Checkbox durch ein Vertrauenselement flankieren, das die Angst auffängt, statt sie zu ignorieren. Zum Beispiel direkt darunter:

> „Du hast oben bereits gesehen, was der Report enthält — deinen größten Befund komplett, die Zahl der übrigen und die strittige Summe."

Kein Garantieversprechen (verboten), sondern ein Verweis auf das, was der Nutzer schon gesehen hat. Da es keine Erstattung gibt, muss der Gratis-Teil die Beweislast tragen — dann sollte man ihn an der Kaufstelle auch erwähnen.

---

## Leck 7 — Zwei Caveats stehen über dem Fold

Der Hero-Subtext endet mit:

> „Deine Abrechnung verlässt dein Gerät nur, wenn du ausdrücklich eine unserer optionalen KI-Funktionen nutzt."

Und die Upload-Dropzone wiederholt es. Die Aussage ist **korrekt und muss bleiben** — das Absolutversprechen wäre falsch. Aber sie ist als *Einschränkung* formuliert und beantwortet eine Frage, die der Nutzer über dem Fold noch nicht gestellt hat.

**Fix — gleiche Aussage, positive Form:**

> „Läuft in deinem Browser. Nichts wird hochgeladen, außer du aktivierst selbst die KI-Erkennung."

Auf Mobil ist der Subtext aktuell **sechs Zeilen** und schiebt den Button nach unten. Kürzen auf zwei Zeilen, die Details wandern in den FAQ-Block, der bereits „Werden meine Daten hochgeladen?" beantwortet.

---

## Leck 8 — Kein Vertrauensanker über dem Fold

Über dem Fold gibt es kein einziges Signal, dass hier ein realer Betreiber und keine Abzock-Seite sitzt. Bei einem Produkt, das Geld verlangt und keine Bewertungen hat, ist das relevant — deutsche Nutzer sind bei „Abrechnung prüfen"-Angeboten vorgeprägt-skeptisch.

**Ehrlich verfügbare Anker (keine erfundenen Zahlen):**
- „Betreiber in Deutschland · Impressum" als sichtbare Zeile, nicht nur im Footer
- „Keine Registrierung · keine Cookies · keine Weitergabe an Dritte"
- „Zahlung über Stripe" bereits vorhanden — auf die Startseite hochziehen
- Der Quellen-Stat-Block (DMB, Betriebskostenspiegel, §556 BGB) steht schon da und **wirkt als Autoritätsanker** — er sollte näher an den ersten CTA.

---

## Leck 9 — Sichtbarer Layout-Fehler auf Mobil

Im Ergebnis-Screenshot überlappt die Footer-Markenleiste („Nebenkosten Ninja") die Vergleichstabelle; die Zeile „(Jahresmitgliedschaft)" wird verdeckt. Es gibt bereits einen Commit `54f827a fix(ui): promo-popup footer overlap` — das Problem scheint an dieser Stelle noch zu bestehen. Genau an der Preisanker-Tabelle, also an einem Conversion-Element.

---

## Priorisierung

| # | Maßnahme | Aufwand | Hebel |
|---|---|---|---|
| 1 | Widerspruch „871 € strittig" vs. „normaler Bereich" auflösen | 15 Min | sehr hoch |
| 2 | Teaser-Labels auf den Rechtsgrund umstellen („nicht umlagefähig") | 1–2 h | sehr hoch |
| 3 | Doppelte Kabel-Position prüfen und fixen | 1 h | hoch (Glaubwürdigkeit) |
| 4 | Prüfbogen entschärfen: Erkennungs-Feedback, Kategorien einklappen | 3–4 h | hoch |
| 5 | E-Mail-Fristerinnerung als Lead-Magnet | 1–2 Tage inkl. Rechtstexte | hoch, strukturell |
| 6 | Hero-Subtext kürzen, Caveat positiv formulieren | 30 Min | mittel |
| 7 | Vertrauenszeile über dem Fold | 30 Min | mittel |
| 8 | Footer-Overlap auf Mobil | 30 Min | mittel |
| 9 | Kauf-Checkbox flankieren | 30 Min | mittel |

**Reihenfolge-Regel:** 1–4 und 8 vor jedem bezahlten Traffic. Wer Klicks kauft, die auf einen Funnel mit diesen Lecks treffen, bezahlt für Absprünge.

---

## Was NICHT getestet werden sollte (noch nicht)

Bei aktuell <100 Besuchern/Monat ist jeder A/B-Test statistisch wertlos — für ein belastbares Ergebnis bei ~5 % Conversion bräuchte es pro Variante rund 1.500–3.000 Besucher. Bis dahin gilt: **nach Prinzip entscheiden, nicht nach Test.** Die oben genannten Punkte sind keine Testhypothesen, sondern Defekte — ein Widerspruch in zwei aufeinanderfolgenden Zeilen muss man nicht A/B-testen.

Ab ~1.000 Check-Starts/Monat werden Tests sinnvoll. Erste Kandidaten dann: Preis 9,90 € vs. 14,90 €, Paywall-Copy „Report freischalten" vs. „Widerspruchsbrief erstellen", Score-Darstellung.
