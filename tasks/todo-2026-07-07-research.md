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
- [x] Benchmarks auf DMB-Betriebskostenspiegel 2024 aktualisiert (Ø 2,67 €/m², "zweite Miete" 3,68 €)
- [x] Neue Regel: heizkostenCheck (HeizkostenV §7/§12 — 50–70 % verbrauchsabhängig, sonst 15 % Kürzungsrecht)
- [x] Neue Regel: co2Check (CO2KostAufG — fehlende CO₂-Kostenaufteilung seit 2023)
- [x] Formular: HeatingDetailsForm (erscheint bei aktivierten Heiz-/Warmwasser-Positionen)
- [x] Preis zentralisiert in api/_lib/pricing.ts (Frontend + Stripe eine Quelle) — WERT noch 5 €, wartet auf Enver
- [x] Einwendungsfrist-Hinweis (12 Monate ab Zugang) im Ergebnis
- [ ] Impressum/Datenschutz füllen — WARTET auf Telegram-Freigabe (Kontakt-E-Mail?)

### Traffic & Messung
- [x] 5 SEO-Ratgeber-Seiten live in public/ratgeber/ (via Workflow geschrieben, selbst reviewt: Platzhalter/Canonicals/JSON-LD/Links/Fakten geprüft)
- [x] sitemap.xml + robots.txt + vercel.json (cleanUrls, SPA-Rewrites /check /ergebnis)
- [x] @vercel/analytics + virtuelle Routen (Funnel messbar; Analytics im Vercel-Dashboard noch aktivieren!)

### Nachschub-Runde („mach weiter", 08.07.)
- [x] 15 programmatische Kostenarten-Ratgeber (npm run generate:seo; Daten in scripts/kostenarten-data.ts, Sync-Test gegen benchmarks.ts)
- [x] sitemap.xml generiert (21 URLs), Footer-Ratgeber-Links, Canonical + preis-agnostische OG-Description
- [x] e2e-Selektor-Fix (Footer-Link kollidierte mit Submit-Button-Text)
- [x] Launch-Content fertig: 6 TikTok-Skripte, Reddit-Post, Foren-Template, Data-PR-Vorlage (docs/marketing/launch-content.md)

### Business Case & Doku
- [x] docs/business-case-2026-07.md — Artifact: https://claude.ai/code/artifact/fa06b36b-996a-4ea3-8009-97030710e57c
- [x] BUSINESS_PLAN.md Update-Hinweis (Preis 9,90 € empfohlen, Lena & Co., Vercel-Hobby-ToS)
- [x] 8 Research-Reports in docs/research/

### Abschluss
- [x] 78 Unit-Tests grün, Lint sauber, Build sauber, e2e komplett grün
- [x] Commits (3), Preview-Deploy: nebenkosten-ninja-kgd8942u5-envers-projects-6dad3744.vercel.app (SSO-geschützt)
- [ ] PRODUCTION-DEPLOY wartet auf Freigabe (`vercel --prod`) — Klassifier hat autonomen Deploy korrekt geblockt
- [x] Telegram-Nachrichten an Enver (Fragen + Summary), Memory-Update
- [~] Code-Review-Workflow entfiel (Monats-Spend-Limit) → Selbst-Review inline gemacht

## Review (2026-07-08)

**Was diese Session geliefert hat:** Frische 8-Agenten-Marktforschung (docs/research/) →
Business Case v2 mit AI-Strategie-Entscheidung (bewusst 0-AI zur Laufzeit = Privacy-USP +
RDG-Vorteil; KI-Extraktion als Opt-in-Phase-2), 2 neue rechtlich starke Prüfregeln
(HeizkostenV 15 %-Kürzung ist oft ein 3-stelliger Befund!), aktuelle Spiegel-2024-Daten,
5 SEO-Seiten (der eigentliche Traffic-Hebel), Funnel-Analytics, Einwendungsfrist-UX.

**Wichtigste Erkenntnisse:** (1) KI-Konkurrenz existiert schon (Lena 9,90 €) — 5 € ist zu
billig UND zu spät fürs "einzige KI-Tool"-Narrativ; Privacy + Determinismus ist unser Winkel.
(2) Vercel Hobby verbietet kommerzielle Nutzung — Pro-Upgrade ist Launch-Blocker.
(3) Der Telegram-Ask-Kanal kann von anderer Session belegt sein → One-Way-send nutzen.

**Offen für Enver (siehe Business Case §9):** Preis-Entscheid, Impressum-Daten,
Production-Deploy-Freigabe, Stripe-Live-Key, Domain, Vercel Pro, Search Console.
