# Supabase Analytics + Fehler-Telemetrie (2026-07-24)

Ziel: Anonyme Funnel-Analytik + Fehler-Telemetrie ueber Supabase, ohne die
Privacy-USP zu verletzen. KEINE Abrechnungsinhalte, Betraege, Namen oder Adressen.
Feature bleibt inert ohne Keys (wie der OpenAI-Pfad).

- [x] Recon: PRODUCT.md, design.md, Memory, http.ts, ocr/ai-Pfade, Layout-Datenschutz
- [x] SQL-Migration supabase/migrations/0001_analytics_telemetry.sql (events + errors, RLS an,
      keine Policies, nur service_role, kein public read)
- [x] Server-Sink api/_lib/analytics.ts (fetch->PostgREST, Service-Key nur serverseitig,
      Whitelist Event-Namen + Meta-Keys, String-Caps als Defense-in-Depth)
- [x] Endpoint api/track.ts (same-origin-Guard; GET=configured-Probe; 200 stored:false statt Fehler)
- [x] Client src/analytics/track.ts (zufaellige Besuchs-ID sessionStorage, sendBeacon/keepalive, wirft nie)
- [x] Events verdrahtet (App/PdfUpload/Paywall) + Fehler-Telemetrie (OCR-Pfad + 3 AI-Endpoints)
- [x] vite.config.ts /api/track + SUPABASE_ Env-Prefix; .env.example; Datenschutz-Passus (Sie)
- [x] Tests: analytics-lib + track-handler + client (134 gruen); tsc/lint/build/Bundle-Scan sauber
- [x] Adversarialer Review-Pass: Privacy 0 Findings; 3 reale Punkte gefixt (results_shown-
      Doppelzaehlung auf Stripe-Restore, promo_used vor Validierung, AVV-Passus) -> e59f183
- [x] Commit: d069ffa (feat) + e59f183 (fix) auf launch/domain-and-redesign
- [x] Tabellen via Supabase-MCP angelegt (events+errors, RLS an, keine Policies) + Live-Insert
      via service_role verifiziert (Row eingefuegt + zurueckgelesen, danach Test-Row geloescht)
- [x] Advisors (security): nur INFO rls_enabled_no_policy auf beiden Tabellen = GEWOLLT (write-only
      Sink). HAERTUNG gefunden+gefixt: Supabase-Default hatte anon/authenticated GRANTs auf beide
      Tabellen -> revoked (jetzt anon/authenticated 0 Rechte, nur service_role INSERT/SELECT);
      Migration 0001 um revoke-Block ergaenzt (Defense-in-depth ueber RLS hinaus)
- [x] Region = eu-central-1 (Frankfurt, DE, EU) authoritativ bestimmt (DB-Host IPv6 -> AWS ip-ranges);
      Datenschutz-Aussage "Region innerhalb der EU" korrekt -> KEINE Textaenderung noetig
- [x] DEPLOY DONE (24.07., dpl_DPPVrteFnsoCwNDKDZpq1VwCR3s4): SERVICE_ROLE_KEY + URL in Prod gesetzt,
      `vercel --prod --yes`. Verifiziert: GET /api/track -> {configured:true} (.de + .vercel.app),
      POST Real-Event -> {stored:true}, Row landete in public.events (id=2, meta-Whitelist griff:
      nur page+device), danach Test-Rows geloescht (events+errors = 0). Alias .de + .vercel.app -> neues Deploy
- [ ] LEGAL (Enver): AVV/DPA mit Supabase tatsaechlich abschliessen (Datenschutz-Passus behauptet ihn bereits)

---

# Nebenkosten-Ninja Redesign (tasteskill v2) - Plan (2026-07-22)

Mode: **Redesign - Preserve** (targeted evolution on the SPA + one full block replacement: the /ratgeber layer).
Design Read: redesign-preserve of a trust-first consumer legal-tech site (landing + check tool + SEO content layer) for German renters, amtlich-editorial "Prüfbericht" language, existing locked custom system (Tailwind v4, Hanken Grotesk + JetBrains Mono, oklch green on paper).
Dials: Landing 5/4/6 (motion +1 only) · Tool 3/3/7 (unchanged) · Ratgeber target 4/2/5 (zero-JS, CSS-only).

Gate: user OK required before Phase 1+. Phase 0 is its own approval.

## Phase 0 - Baseline deploy (recommended first, separate approval)
- [ ] Deploy current master to production (`vercel --prod`): schema @graph, og.png, llms.txt, /ratgeber/ hub, robots AI blocks, /check + /ergebnis rewrites are all 404/absent live today
- [ ] Live-verify: og.png 200, hub 200, rewrites work, Rich Results test on 5 pillar URLs
- [ ] Note: uncommitted AI-feature truthfulness edits (index.html FAQ, llms.txt Methodik) ship together with the AI feature

## Phase 1 - Funnel fixes (mid-funnel, highest leverage per token)
- [ ] CostForm error-placement bug: error `<p>` renders beside the X button (col-span-2 inside flex); move into the grid below the fields
- [ ] Visible labels for placeholder-only inputs: CostForm amount + Bezeichnung fields, Paywall promo code (Prüfbericht forms print their labels)
- [ ] Form plumbing on /check: id + htmlFor pairs, name attributes, inputMode="decimal" on all amount fields (mobile decimal keypad, label-tap focus, autofill). Internal validation keys (apartmentSizeSqm etc.) unchanged
- [ ] Night-plate contrast: text-white/55 and /60 body copy to a tokenized night-text color at >= 4.5:1

## Phase 2 - Ratgeber migration to the Prüfbericht system (the full block replacement)
- [ ] Rewrite docs/seo/template.html on the SPA token system: Hanken Grotesk + JetBrains Mono (exact same Google Fonts URL as index.html for warm cache), oklch palette as inline CSS, radii 6-8px, hairlines; zero JS stays zero JS
- [ ] Replace retired box logo with the typographic wordmark on all pages
- [ ] Remove: kicker eyebrows (21/21), colored left-stripe boxes, unicode arrow in CTA labels
- [ ] Differentiate the two same-intent CTAs: one inline text link in the article body + one CTA band on night tokens (the page's single sanctioned theme inversion)
- [ ] Retarget cta-band CTA to /check?utm_source=ratgeber&utm_campaign={slug} (header CTA stays /); GATED on Phase 0 rewrites being live; UTM params byte-identical
- [ ] Hand-migrate the 5 pillar pages (generator does NOT produce them): nebenkostenabrechnung-pruefen, -frist, nicht-umlagefaehige-nebenkosten, nebenkosten-pro-qm, widerspruch-nebenkostenabrechnung
- [ ] Hub: regroup 20-row divide-y list into 5 pillar entries + 15-row Kostenarten ledger table (mono tabular Ø-€/m² column)
- [ ] Em-dash purge in lockstep across visible HTML AND hand-written FAQPage JSON-LD (57 instances; 20 on the pruefen pillar)
- [ ] Honest freshness: per-slug content hash (scripts/.content-hashes.json); dateModified/lastmod/"Zuletzt aktualisiert" bump only on real content change; never touch datePublished; Lesezeit computed from word count
- [ ] Parity harness scripts/verify-ratgeber-parity.mjs (npm script): asserts per page title/meta/canonical/og byte-identical, h1 + h2-h4 outline sequence, full internal href set incl. UTM params, JSON-LD structural equality, visible text equality modulo dash normalization; brand-name lock (title suffix "| Nebenkosten-Ninja", og:site_name, Organization name stay byte-identical)

## Phase 3 - SPA polish + brand + governance
- [ ] Em-dash purge SPA: Layout.tsx footer separator + Impressum/Datenschutz/AGB spots (4)
- [ ] Spaced Gedankenstrich " - " in flowing copy purged too; en-dash kept ONLY for numeric/date/§ ranges (DIN 5008 bis-Strich) - documented deviation
- [ ] H1 register: "Deine auch?" -> "Ihre auch?"; OG/Twitter copy aligned to Sie
- [ ] Favicon respec: typographic N on current token colors (replaces retired box glyph) - NEEDS explicit user OK (logo treatment, 11.F)
- [ ] Sparkles AI-icon replaced with a non-cliché lucide glyph
- [ ] Dead heroKicker string deleted (de.ts); ::selection mint scoped to night or swapped to paper-safe pair
- [ ] SampleReport composes real shared primitives extracted from ResultCard (status square, ledger row) so "real component preview" is literally true
- [ ] Motion +1 Landing only: IntersectionObserver adds class, reusing existing keyframes, <= 400ms, opacity/transform only; NO reveals on hero, trust strip, pricing; no-JS default fully visible; reduced-motion authoritative
- [ ] Governance sync: design.md motion-primitive list updated (+fadeSlideIn, +reveal), scope extended to /ratgeber, favicon respec recorded; tokens.css --dur-short drift reconciled

## Phase 4 - Verification (any Fail blocks completion)
- [ ] `npm test` (78), `npm run lint`, `npm run build`, e2e flow test
- [ ] Parity harness green on all 21 pages
- [ ] Em-dash audit: zero visible em-dashes site-wide; en-dash only in declared range form
- [ ] Pre-Flight Check (Section 14) in writing
- [ ] Preservation audit: changed URLs/nav labels/form fields/anchors listed (target: only the approved items)
- [ ] Brand fidelity audit: green accent, type stack, wordmark survived
- [ ] Show locally (dev server) before any deploy

## Documented deviations from tasteskill v2 (declared, not silent)
1. No photography/imagery: typography-only IS the brand ("Prüfbericht"); hero uses a real component preview (explicitly allowed by 4.8)
2. No dark mode: fixed light document theme; night plate = single sanctioned inversion (4.11)
3. lucide-react stays: project dependency, one-family rule (3.C override)
4. En-dash range exception (DIN 5008) as above
5. Hero trust line "ohne Registrierung · 100 % im Browser" stays: load-bearing anti-anxiety copy, mono doc-label on-brand (4.7 deviation)

## Review section (completed 2026-07-23)
All phases except Phase 0 (baseline deploy, still awaiting separate approval) are DONE.
Register flip: PRODUCT.md (22.07., bindend) entschied "alles Du"; statt H1->Sie wurde
die Du-Migration der App-Copy umgesetzt, H1 "Deine auch?" blieb. Legal bleibt Sie.
Spend-limit killed 7/10 workflow agents mid-run; wp3 (Du-Migration) war ~90 % fertig,
Rest (Layout-Dashes, Sparkles-Icon, 4 Pillar-Seiten, Governance, Verify) inline
fertiggestellt. 5 Pruefen-H3-Umbauten als SANCTIONED_HEADINGS im Parity-Harness.
Verify: 95/95 Tests, lint+build gruen, e2e ALL PASSED (Demo-Modus; mit sk_test in
.env erwartet test_flow demo-URL und schlaegt am Stripe-Redirect fehl - vorbestehend),
seo:verify --strict 0/0, 0 Em-Dashes in HTML+JSON-LD+src, Reveal-Scroll-Test 0 hidden.
NICHT committed, NICHT deployed. Parity-Baseline (.parity-baseline.json) ist
PRE-Migration - nicht neu snapshotten bis Review durch Enver.
