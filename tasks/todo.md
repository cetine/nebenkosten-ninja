# Nebenkosten-Ninja — Research-Update & Money-Hebel (2026-07-07)

Kontext: Produkt existiert & ist live (nebenkosten-ninja.vercel.app, 5 €-Freemium).
Diese Session: 8-Agenten-Marktforschung (docs/research/) → Business Case v2 + Produkt-Upgrades.

## Tasks

### Verifikation Ist-Zustand
- [x] 67 Unit-Tests grün, Build sauber, e2e komplett grün
- [x] Lint-Fehler gefixt (FORMAL_LABELS → eigenes Modul)
- [x] Live-Deployment bestätigt (Vercel Production, 3 Deployments)

### Research (Workflow, 8 Agenten)
- [x] Vertragsklar-Analyse, Markt/Wettbewerb, Recht (RDG/BGB/BetrKV/HeizkV/CO2KostAufG),
      SEO/Nachfrage, AI-Pipeline-Kosten, Pricing, Design → docs/research/*.md

### Produkt-Upgrades (research-getrieben)
- [ ] Benchmarks auf DMB-Betriebskostenspiegel 2024 aktualisieren (Ø 2,67 €/m², "zweite Miete" 3,68 €)
- [ ] Neue Regel: heizkostenCheck (HeizkostenV §7/§12 — 50–70 % verbrauchsabhängig, sonst 15 % Kürzungsrecht)
- [ ] Neue Regel: co2Check (CO2KostAufG — fehlende CO₂-Kostenaufteilung seit 2023)
- [ ] Formular: optionale Heizkosten-Detail-Felder (verbrauchsabhängiger Anteil, CO₂-Aufteilung sichtbar?)
- [ ] Preis zentralisieren + per Telegram-Antwort setzen (Empfehlung 9,90 €)
- [ ] Einwendungsfrist-Hinweis (12 Monate ab Zugang) im Ergebnis
- [ ] Impressum/Datenschutz füllen (nach Telegram-Freigabe)

### Traffic & Messung
- [ ] 5 SEO-Ratgeber-Seiten (statisch, public/ratgeber/): prüfen, fristen, nicht-umlagefähig, pro-qm, widerspruch
- [ ] sitemap.xml + robots.txt
- [ ] Vercel Web Analytics + virtuelle Routen (Funnel: /check, /ergebnis)

### Business Case & Doku
- [ ] docs/business-case-2026-07.md (Markt, Wettbewerb, Recht, AI-Strategie, Unit Economics, GTM, Risiken, Kill-Kriterien)
- [ ] BUSINESS_PLAN.md aktualisieren (Preis, Spiegel 2024, Wettbewerber-Realität: Lena & Co.)
- [ ] Artifact-Seite mit Business Case für Enver

### Abschluss
- [ ] Alle Tests + e2e grün, Build sauber
- [ ] Code-Review (Workflow) über den Diff
- [ ] Commits, Preview-Deploy (Production erst nach Freigabe)
- [ ] Telegram-Summary an Enver, Memory-Update

## Review
(wird am Ende ergänzt)
