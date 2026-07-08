# Business Case „Nebenkosten Ninja"

## 1) Business-Case-Skelett

**Kernthese (3 Sätze):** Rund 20 Mio. deutsche Mieterhaushalte erhalten jährlich eine Nebenkostenabrechnung, von denen mindestens jede zweite fehlerhaft ist (Ø 200–500 € Überzahlung) — ein Massenmarkt mit eingebautem 10x-ROI-Pitch. Nebenkosten Ninja überträgt das erprobte Vertragsklar-Playbook (Upload → AI-Check → Report, ohne Registrierung) auf diese Nische und besetzt die offene Lücke zwischen Billig-KI-Tools (9,90 €, ohne Marke) und Mineko (49 €, 5 Tage Wartezeit) mit einem Instant-Check inkl. deterministischer Nachrechnung. Da AI-Kosten <1 % des Verkaufspreises und Fixkosten ~45–100 €/Monat betragen, ist das Geschäft strukturell hochmargig — der einzige Engpass ist Traffic, nicht Marge.

**TAM/SAM/SOM (Herleitung):**
- **TAM:** ~20 Mio. Abrechnungen/Jahr × 29 € ≈ **580 Mio. €/Jahr** (theoretisch).
- **SAM:** Online-Kaufintention: Kauf-Keywords („prüfen lassen") niedrig fünfstellig/Monat ≈ 150–300k qualifizierte Suchen/Jahr, plus Social/PR-Reichweite → ~400–500k erreichbare Prüfwillige ≈ **10–15 Mio. €/Jahr**.
- **SOM Jahr 1 (Solo, organisch):** 1.500–4.000 Verkäufe ≈ **45–120k € Umsatz**. Plausibilisierung: Mineko schafft mit Marke und Versicherer-Kanal ~15k Prüfungen/Jahr; 10–25 % davon organisch als Newcomer ist ambitioniert, aber saisongestützt erreichbar.

**Preismodell (Empfehlung):** Freemium + Single-SKU: Gratis-Quick-Check (Fristen + Teaser „3 auffällige Positionen gefunden") → **„Ninja-Report" 29 € einmalig** (Detailbericht + Widerspruchsvorlage), A/B-Test 19 vs. 29 € in Woche 1–4. Geld-zurück-Garantie („Finden wir nichts, zahlst du nichts"). Kein Abo (Kauffrequenz 1x/Jahr).

**Break-even:** DB pro Verkauf ~23 € (mit USt) bzw. ~27 € (Kleinunternehmerregelung). Fixkosten ab Monetarisierung ~45–100 €/Monat (Vercel Pro, Supabase Pro, Domains) → operativer Break-even bei **2–5 Verkäufen/Monat**. Inkl. kalkulatorischem Gründerlohn von 3.000 €/Monat: ~110–130 Verkäufe/Monat ≈ ~4.000 Gratis-Checks bei 3 % Conversion — realistisch nur in der Saison Q4–Q2.

**Top-3-Risiken + Mitigation:**
1. **RDG-Grauzone:** KI-Einzelfallbewertung ist ungeklärte Rechtslage; Disclaimer heilen nichts. → Architektur-Split strikt umsetzen (Regel-Engine liefert Befunde, LLM formuliert nur allgemeine Rechtsinfo, keine individuellen Handlungsempfehlungen); Produktdesign vor Launch anwaltlich prüfen lassen.
2. **Commoditisierung/Wettbewerb:** 6+ KI-Newcomer (Lena ab 9,90 €), Mieterverein Hamburg sogar gratis. → Differenzierung über Marke (Du-Ton, Ninja-Branding), Speed, Geld-zurück-Garantie, Cross-Selling an Vertragsklar-Nutzer; SEO/Content vor Q4-Peak stehen haben.
3. **Traffic-Engpass:** Marge ist irrelevant, wenn niemand kommt; Head-Keywords sind von Finanztip/Versicherern besetzt. → Long-Tail-SEO (5 Launch-Seiten), TikTok-Serie, Data-PR nach Mineko-Vorbild; Kill-Kriterium definieren (s. u.).

## 2) GAP-Liste (unbeantwortet oder widersprüchlich)

1. **Vertragsklar-Traktion fehlt komplett:** Kein Report nennt Umsatz/Conversion des bestehenden Produkts — der wichtigste interne Beweis, ob das Playbook überhaupt funktioniert, fehlt.
2. **Widerspruch beim Musterbrief:** Pricing- und Vertragsklar-Report nennen den Widerspruchsbrief als DEN Kaufgrund; der Recht-Report stuft individuelle Handlungsempfehlungen/Durchsetzung als RDG-kritisch ein. Ob ein personalisierter Widerspruchs-Generator lizenzfrei zulässig ist, ist ungeklärt — das betrifft den Kern des Angebots.
3. **Preis-Spannung unaufgelöst:** 29 € (Pricing-Report) vs. Sweet Spot 9–19 € (Markt-Report) vs. 3,99 € Vertragsklar-Anker — keine Zahlungsbereitschaftsdaten, nur Wettbewerbsanker.
4. **Suchvolumina unverifiziert:** Alle Volumina sind SERP-basierte Schätzungen; keine Keyword-Tool-Daten, keine CAC-Schätzung für Paid als Fallback.
5. **Extraktionsqualität unbewiesen:** Kein Eval-Set; Genauigkeit bei Handyfotos und mehrspaltigen Hausverwaltungs-Tabellen ist reine Annahme. Zudem ungeklärt: Viele Prüfungen (Verteilerschlüssel, „sonstige Kosten") brauchen den **Mietvertrag** — ohne ihn sinkt die Prüftiefe deutlich; kein Report adressiert das.
6. **Fehlerquoten-Spreizung** (50 % DMB vs. 93 % Mineko) — welcher Claim rechtssicher beworben werden darf, ist offen.
7. **DPMA-Markenrecherche** und die 3-%-Conversion-Annahme sind ungeprüft; Free-Tier-Missbrauchskosten nicht modelliert.

## 3) GO/NO-GO-Empfehlung

**GO — als schlankes Saisongeschäft mit begrenztem Einsatz (~4–6 Wochen Build), unter fünf Bedingungen:**
1. **RDG-Gutachten vorab** (Fachanwalt, Fokus Widerspruchs-Feature): Fällt der Musterbrief rechtlich weg, Value Proposition neu bewerten — das ist die einzige echte NO-GO-Schwelle.
2. **Eval-Set vor Paid-Launch:** 50 echte Abrechnungen, ≥90 % Feldgenauigkeit inkl. Fotos; sonst kein Verkauf.
3. **Launch bis September 2026** (heute Juli), damit SEO/Content zum Q4-Peak greift; Domains und DPMA-Check sofort.
4. **Preisvalidierung statt Bauchgefühl:** A/B 19/29 € ab Tag 1.
5. **Kill-Kriterium:** <1 % Free→Paid-Conversion oder <50 Verkäufe bis Ende Februar 2027 (nach vollem Saisonpeak) → einstellen oder in Vertragsklar als Feature mergen.

Begründung: Downside ist klein (Fixkosten minimal, Stack vorhanden, Code wiederverwendbar), Upside real (45–120k € Jahr 1, B2B2C-Option), aber das Zeitfenster gegen Lena & Co. schließt sich — Geschwindigkeit schlägt Perfektion.