# Rechnet sich bezahlte Werbung? — die Mathematik

## Die eine Formel, die alles entscheidet

> **Maximal zahlbarer Klickpreis = Deckungsbeitrag × Kaufquote pro Besucher**

Alles andere im Werbegeschäft ist Verhandlung um diese Zahl.

## Deckungsbeitrag

| | Vollpreis | mit SOMMER20 |
|---|---|---|
| Preis | 9,90 € | 7,92 € |
| Stripe (1,5 % + 0,25 €) | −0,40 € | −0,37 € |
| Grenzkosten Check | 0,00 € | 0,00 € |
| KI-Report (nur bei Nutzung, geschätzt) | −0,01 bis −0,05 € | dito |
| **Deckungsbeitrag** | **≈ 9,50 €** | **≈ 7,55 €** |

Kleinunternehmer §19 UStG: kein Vorsteuerabzug auf Werbekosten. **Jeder Euro Werbung kostet einen vollen Euro** — anders als bei regelbesteuerten Wettbewerbern, die sich 19 % zurückholen. Das ist ein struktureller Nachteil von rund 19 % auf jeden Werbeeuro und gehört in jede Kalkulation.

## Kaufquote pro Besucher — die ehrliche Bandbreite

Es gibt **keine gemessenen Werte** (Vercel Analytics aus, 6 Testbesucher). Also mit Zielwerten und Benchmarks rechnen und das als Annahme kennzeichnen:

```
Besucher → Check gestartet      Ziel 25 %   (kalter Werbetraffic realistisch eher 10–20 %)
Check gestartet → Ergebnis      ~80 %       (Formular-Abbrüche, siehe CRO-Leck 4)
Ergebnis → Kauf                 Ziel 5 %    (Freemium-Einmalkauf üblich 2–5 %)
────────────────────────────────────────────
Besucher → Kauf                 ≈ 1,0 %     (bei kaltem Traffic eher 0,4–0,8 %)
```

## Der maximal zahlbare Klickpreis

| Besucher→Kauf | max. CPC bei 9,90 € | max. CPC bei 19,90 € |
|---|---|---|
| 0,5 % | **0,05 €** | 0,10 € |
| 1,0 % (Zielwert) | **0,10 €** | 0,19 € |
| 2,0 % (optimistisch) | **0,19 €** | 0,39 € |
| 5,0 % (unrealistisch kalt) | 0,48 € | 0,97 € |

Und das ist der **Break-even** — bei diesen Werten verdient man exakt null. Für echten Gewinn müsste der CPC bei der Hälfte liegen.

## Was Klicks tatsächlich kosten

Deutsche Rechts- und Versicherungs-Keywords gehören zu den teuersten Segmenten bei Google Ads überhaupt — Wettbewerber wie Mineko, Conny und Anwaltsportale bieten auf dieselben Begriffe und rechnen mit **Kundenwerten von 50 bis mehrere hundert Euro**. Deren Schmerzgrenze liegt um Größenordnungen höher.

*(Konkrete CPC-Werte für „nebenkostenabrechnung prüfen" & Co. liefert die laufende Recherche — die Größenordnung ist aber schon jetzt eindeutig: nicht Cent-, sondern Euro-Bereich.)*

## Das Urteil

**Bezahlte Suchanzeigen auf die Haupt-Keywords sind bei 9,90 € strukturell nicht finanzierbar.** Nicht wegen schlechter Umsetzung, sondern wegen Arithmetik: Das Produkt darf ~10 Cent pro Klick zahlen, der Markt ruft ein Vielfaches auf.

Das ist keine Meinung, sondern eine Rechnung — und sie deckt sich mit der Einschätzung im eigenen Business-Case („Kein Google Ads vor Preiserhöhung + Upsells").

## Die eigentliche Ursache: der Kundenwert endet nach 9,50 €

Das ist der Kern des Problems, und er ist wichtiger als jede Kanalfrage:

- Ein Kauf schaltet **genau eine Abrechnung** frei → kein Wiederkauf im selben Jahr.
- **Keine E-Mail-Adresse** → keine zweite Kontaktchance, kein nächstes Jahr.
- **Kein Empfehlungsmechanismus** → kein organischer Multiplikator.
- **Kein Abo, kein Upsell** → der Kunde ist nach 9,50 € abgeschlossen.

Kundenwert = 9,50 €, ein einziges Mal. Mit einem so kurzen Kundenwert funktioniert bezahlte Kundengewinnung in praktisch keinem Markt. Wettbewerber mit 49–89 € oder Erfolgsprovision haben schlicht mehr Spielraum, um Klicks zu kaufen.

**Konsequenz:** Solange der Kundenwert nicht steigt, ist die richtige Antwort auf „wo schalte ich Werbung?" — **noch nirgends**. Erst den Kundenwert reparieren, dann über Werbung reden.

## Die vier Hebel, die Werbung überhaupt erst ermöglichen

Nach Wirkung sortiert:

**1. E-Mail-Erfassung über die Fristerinnerung** *(größter Hebel, kein Preisrisiko)*
Die Einwendungsfrist läuft 12 Monate. Wer heute nicht kauft, hat in 8 Monaten immer noch dasselbe Problem — und im nächsten Jahr wieder eine Abrechnung. Eine E-Mail verwandelt einen einmaligen Besuch in mehrere Kaufchancen. Das Feature ist im Produkt bereits angelegt (Fristberechnung + Kalendereintrag), es fehlt nur der E-Mail-Weg. Details: CRO-Audit, Leck 5.

**2. Preis testen** *(schnellster Hebel)*
9,90 € wurde gesetzt, um Lena zu parieren — nicht, weil Zahlungsbereitschaft gemessen wurde. Der Preisanker auf der Seite ist 62–200 €. Wer gerade erfahren hat, dass 871 € strittig sind, entscheidet zwischen 9,90 € und 19,90 € kaum anders. Bei gleicher Conversion verdoppelt das den zahlbaren Klickpreis. **Voraussetzung: erst messen können, dann ändern.** Der Preis ist eine Zeile in `api/_lib/pricing.ts`. Ohnehin fällig, weil SOMMER20 am 31.08.2026 ausläuft und die Nachfolgeregelung offen ist.

**3. Mehr-Abrechnungs-Bündel** *(passt zum Ein-Kauf-ein-Dokument-Modell)*
„Zweite Abrechnung dazu: +4 €" — WGs, Eltern, Vorjahre. Kostet nichts in der Herstellung und hebt den Durchschnittsbon.

**4. Cross-Selling mit Vertragsklar** *(vorhanden, ungenutzt)*
Mietvertrag und Nebenkostenabrechnung betreffen exakt dieselbe Person. Zwei Produkte desselben Betreibers, geteilter Stripe-Account — und kein sichtbarer Verweis aufeinander. Der billigste unausgeschöpfte Kanal überhaupt.

> ⚠️ **Nicht ohne Rechtsprüfung:** Der im Business-Case erwähnte Verkauf von Anwalts-Leads (10–30 €/Lead) berührt §49b Abs. 3 BRAO (Provisionsverbot für Mandatsvermittlung). Das ist kein Detail, sondern potenziell der Unterschied zwischen zulässigem Geschäftsmodell und Berufsrechtsverstoß auf Anwaltsseite. Läuft in der Recherche mit.

## Wo Werbung trotzdem funktionieren *kann*

Nicht jede Werbung ist ein Klickpreis-Auktionsmarkt:

- **Sehr enge Long-Tail-Suchbegriffe** mit wenig Wettbewerb und hoher Kaufabsicht — kleine Mengen, aber möglicherweise unter der Schmerzgrenze.
- **Social-Werbung nach organischem Beweis:** Erst ein Video finden, das organisch funktioniert, dann *dieses* Video mit Budget verstärken. Man kauft dann eine belegte Conversion-Kette statt einer Hoffnung.
- ~~**Retargeting** auf Besucher, die den Check gestartet, aber nicht gekauft haben~~ — **fällt weg.** Google führt „Informationen zu finanziellen Schwierigkeiten" als *sensible Interessenkategorie*; Werbetreibende in dieser Kategorie dürfen **keine selbst kuratierten Zielgruppen** verwenden. Eigenes Remarketing ist damit für dieses Produkt bei Google gesperrt — unabhängig von Budget und Consent-Banner. (Quelle: support.google.com/adspolicy/answer/143465)

Alle drei setzen voraus, dass **Messung existiert**. Ohne Zahlen ist jede Werbeausgabe eine Spende.

## Die Reihenfolge, die sich daraus ergibt

```
1. Messen können        (Analytics an, Search Console, UTM)   — ohne das ist alles blind
2. Funnel reparieren    (CRO-Lecks 1–4)                        — sonst kauft man Absprünge
3. Kundenwert erhöhen   (E-Mail, Preis, Bündel, Cross-Sell)   — sonst rechnet Werbung nie
4. Kostenlos Reichweite (SEO, Community, PR, Social)           — Beweis sammeln
5. Erst dann: Werbung   (klein, gemessen, mit Abbruchkriterium)
```

Schritt 5 vor Schritt 1 ist der teuerste Fehler, den man in diesem Geschäft machen kann.
