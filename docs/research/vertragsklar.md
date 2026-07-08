# Analyse Vertragsklar.de — Playbook-Vorlage für „Nebenkosten Ninja"

## 1. Produkt & Positionierung
VertragsKlar ([vertragsklar.de](https://www.vertragsklar.de/)) ist ein KI-Vertragscheck mit dem Claim **„KI-Vertragsanalyse in Sekunden"**. Positionierung: ein Multi-KI-System, das wie eine „Kanzlei mit fünf Fachanwälten" arbeitet — spezialisierte Modelle prüfen Verträge nach deutschem Recht (BGB, AGB-Recht, Miet- und Arbeitsrecht). Abgedeckte Dokumenttypen: **Mietverträge, Arbeitsverträge, AGB**. Kernversprechen: klauselweise Analyse mit Risikobewertung (Ampelsystem) und konkreten Verhandlungsempfehlungen, „vollständige Analyse in unter 2 Minuten".

**Zielgruppe:** Privatpersonen (Mieter, Arbeitnehmer) und kleine Gewerbetreibende, die einen Vertrag vor Unterschrift prüfen wollen — preissensibel, ohne Anwaltszugang, DSGVO-bewusst.

## 2. Funnel (Landing → Bezahlung)
Der Funnel ist radikal kurz und reibungsarm:
1. **Landing = App**: Primär-CTA „Jetzt Vertrag prüfen" scrollt direkt zum Upload-Bereich (Drag & Drop; PDF/DOCX/TXT bis 50 MB). Keine separaten Preis-/FAQ-Seiten — alles auf einer Page.
2. **Keine Registrierung**, kein Account, kein Login erkennbar.
3. **Bezahlung via Stripe** direkt nach dem Upload — Leistung wird laut AGB „erst nach erfolgreicher Zahlungsbestätigung erbracht" (Pay-before-Result).
4. **Ergebnis**: PDF-Bericht per E-Mail, Analysezeit <2 Min.
5. **Kein Free-Tier / keine Gratis-Vorschau** — der Kauf erfolgt „blind" auf Basis des Nutzenversprechens.

## 3. Preismodell
- **3,99 € pro Analyse**, Pay-per-Use, Endpreis inkl. USt., kein Abo, keine versteckten Kosten. Stripe als einziger Zahlungsweg.
- Widerruf: 14 Tage für Verbraucher, aber **Erlöschen bei vollständiger Leistungserbringung** — Kunde bestätigt dies beim Kauf (Standardkonstruktion nach § 356 Abs. 5 BGB für digitale Inhalte).

## 4. Rechtliche Absicherung
Sehr konsequent gelöst — das ist der wichtigste übertragbare Baustein:
- Expliziter Disclaimer: Die Analyse ist **„keine Rechtsberatung im Sinne des RDG"**, sondern eine „technische Analyse von Vertragsdokumenten mittels spezialisierter Algorithmen und mehrerer KI-Systeme"; Ergebnisse dienen „ausschließlich der ersten Orientierung" und ersetzen keinen Anwalt ([Impressum](https://www.vertragsklar.de/legal/impressum), [AGB](https://www.vertragsklar.de/legal/agb)).
- Footer-Hinweis „Keine Rechtsberatung"; Haftungsausschluss für „inhaltliche Richtigkeit, Vollständigkeit und Aktualität der Analyseergebnisse" (§ 7 AGB).
- Datenschutz als Vertrauensanker: automatische, unwiderrufliche Löschung nach max. 24 h, DSGVO-konform, SSL, Serverstandort Deutschland / „Made in Germany".
- Betreiber laut Impressum: Enver Cetin, Lärchenstraße 20C, 84435 Lengdorf (Einzelunternehmer); Kontakt nur noreply@vertragsklar.de — auffällig: keine erreichbare Support-Adresse (impressumsrechtlich grenzwertig, für V2 verbessern).

## 5. Design-Sprache
Aus dem Quelltext extrahierte Farbpalette: **Apple-Designsystem** — #0071e3 (Apple-Blau als Primär-/CTA-Farbe), #1d1d1f (Fast-Schwarz-Text), #86868b (Grau), #f5f5f7 (heller Hintergrund), dazu iOS-Systemfarben (#34c759 Grün, #ff9f0a Orange, #ff375f Rot, #5856d6 Indigo, #af52de Violett) als Akzente/Tints — vermutlich für die fünf „Fachbereich"-Karten und das Ampelsystem. Ton: sachlich, vertrauensbildend, technisch-juristisch, Icon-gestützt (⚡🔒🇩🇪). Minimalistisches One-Pager-Layout. **Schwäche:** keine Testimonials, Nutzerzahlen oder Presselogos — Social Proof fehlt komplett.

## 6. Übertragbarkeit auf „Nebenkosten Ninja"

**1:1 übernehmbar (Playbook-Kern):**
- One-Pager-Funnel ohne Registrierung: Upload → Stripe → PDF-Report per E-Mail.
- Pay-per-Use-Preispunkt im Impulskauf-Bereich (3,99–9,99 €; bei Nebenkosten ist mehr Zahlungsbereitschaft plausibel, da konkretes Rückforderungspotenzial winkt — *Schätzung*).
- RDG-Disclaimer-Konstruktion („technische Analyse, keine Rechtsberatung, erste Orientierung") + Haftungsausschluss + Widerrufs-Erlöschensklausel — juristisch identisch anwendbar.
- Datenschutz-Trust-Stack: 24h-Löschung, DSGVO, Deutschland-Hosting.
- Apple-artige, cleane Design-Sprache mit Ampel-Risikobewertung.
- Stripe + Free-Tier-Infrastruktur (Architektur wiederverwendbar).

**Muss anders sein:**
- **Input ist kein sauberer Vertragstext**: Nebenkostenabrechnungen sind oft Scans/Fotos mit Tabellen — OCR/Vision-Pipeline und Tabellenextraktion nötig statt reiner Textanalyse; Foto-Upload vom Handy ist Pflicht (Mieter fotografieren Briefe).
- **Prüfebene ist rechnerisch + rechtlich**: Neben Klausel-Check (umlagefähig nach BetrKV? Frist § 556 Abs. 3 BGB eingehalten? Verteilerschlüssel korrekt? Heizkosten nach HeizkostenV 50–70 % verbrauchsabhängig?) braucht es echte Nachrechnung — das ist deterministische Logik, nicht nur LLM.
- **Emotionaler Hook ist stärker**: Nicht „Risiko vermeiden", sondern **„Geld zurückholen"** — laut verbreiteter Verbraucherschützer-Aussage ist etwa jede zweite Abrechnung fehlerhaft (*häufig zitierte Zahl, z. B. von Mietervereinen/Finanztip; genaue Quote nicht amtlich verifiziert — als Marketing-Claim mit Quellenangabe nutzen*). Ein „geschätztes Rückforderungspotenzial in €" im Report ist der Killer-Feature-Unterschied.
- **Free-Tier-Teaser einbauen**: Anders als VertragsKlar sollte ein kostenloser Quick-Check (z. B. Fristprüfung + 1–2 gefundene Probleme angeteasert) die Conversion treiben — die Zahlungshürde ohne Vorschau ist die größte Schwäche des Originals.
- **Saisonalität & Follow-up**: Abrechnungen kommen geballt (Q4–Q2); Output sollte zusätzlich einen **Widerspruchs-Musterbrief** enthalten (innerhalb 12-Monats-Frist des § 556 BGB) — mehr Handlungswert als beim Vertragscheck.
- **Wettbewerb beachten**: Im Nebenkosten-Segment existieren etablierte Anbieter (z. B. Mietervereine, Conny/wenigermiete-Modelle, klassische Abrechnungsprüfdienste) — Differenzierung über Preis, Speed und Self-Service.

## Key Facts
- Produkt: KI-Analyse von Miet-/Arbeitsverträgen & AGB, klauselweise mit Ampel-Risikobewertung ([vertragsklar.de](https://www.vertragsklar.de/))
- Preis: **3,99 € pro Analyse**, Pay-per-Use, kein Abo, Stripe-Checkout
- Funnel: One-Pager → Drag&Drop-Upload → Bezahlung → **PDF-Report per E-Mail in <2 Min**, ohne Registrierung
- Kein Free-Tier, keine Gratis-Vorschau, kein Social Proof (Testimonials/Zahlen fehlen)
- RDG-Absicherung: „technische Analyse, keine Rechtsberatung", nur „erste Orientierung" ([AGB](https://www.vertragsklar.de/legal/agb))
- Haftungsausschluss für Analyseergebnisse + Widerrufserlöschen bei Leistungserbringung
- Trust-Stack: DSGVO, SSL, Deutschland-Hosting, automatische Datenlöschung nach 24 h
- Betreiber: Enver Cetin (Einzelunternehmer), Lengdorf/Bayern; Kontakt nur noreply-Adresse ([Impressum](https://www.vertragsklar.de/legal/impressum))
- Design: Apple-Palette (#0071e3-Blau, #f5f5f7, iOS-Akzentfarben), minimalistisch, sachlich-vertrauensbildend (aus Quelltext verifiziert)
- Für Nebenkosten-Check neu nötig: OCR/Foto-Pipeline, deterministische Nachrechnung (BetrKV/HeizkostenV/§ 556 BGB), „Geld-zurück"-Framing, Free-Teaser, Widerspruchs-Musterbrief

Sources: [vertragsklar.de](https://www.vertragsklar.de/), [Impressum](https://www.vertragsklar.de/legal/impressum), [AGB](https://www.vertragsklar.de/legal/agb)