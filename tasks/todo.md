# Nebenkosten-Ninja — Freemium Build (2026-06-11)

Goal: turn the existing free NebenCheck into **Nebenkosten-Ninja** — a freemium product.
Free tier: zero-cost client-side check (score + issue count + savings teaser).
Paid tier (5 €, Stripe one-time): all findings in detail + Widerspruchs-Musterbrief + Belegeinsicht guide.

## Architecture (kept simple)

- Vite + React SPA, all analysis client-side (zero marginal cost per check)
- 2 Vercel serverless functions: `api/checkout` (create Stripe session), `api/verify` (verify payment)
- No database. Unlock state in localStorage, verified against Stripe session ID.
- Demo mode when STRIPE_SECRET_KEY is absent (for local dev/e2e).

## Tasks

### Engine
- [x] Fix units bug: benchmarks are EUR/m²/MONTH, engine compared annual values (everything would alert with real data)
- [x] totalCheck: compare against sum of benchmarks for present categories (not flat 2.88)
- [x] Add `ruleId` + `savingPotentialEur` to CheckResult
- [x] New rule: deadlineCheck (§556 Abs. 3 BGB — 12-month delivery deadline, Nachforderung invalid)
- [x] New rule: kabelCheck (Kabel-TV not allocatable since 01.07.2024, TKG amendment)
- [x] Savings estimation per finding + summarize.ts (score 0–100, counts, total savings potential)
- [x] Update existing tests for monthly units, add tests for new rules + summarize

### Paid deliverables
- [x] Widerspruchsbrief generator (letter text from findings, §556/§259 BGB, Belegeinsicht, Vorbehalt)
- [x] Letter tests

### PDF upload (zero-cost extraction)
- [x] parseStatementText.ts — pure regex parser (German amounts, category keywords, sqm, period, Nachzahlung)
- [x] extractPdf.ts — lazy pdfjs-dist wrapper
- [x] PdfUpload.tsx dropzone, prefills the form
- [x] Parser tests

### Payment + freemium
- [x] api/_lib/core.ts + api/checkout.ts + api/verify.ts (Vercel functions, demo fallback)
- [x] Vite dev middleware serving the same handlers locally
- [x] App: persist state across Stripe redirect, unlock flow, localStorage
- [x] ResultsDashboard: free summary (score, counts, savings teaser) + locked/blurred details + Paywall card
- [x] Letter view (paid): copy + download

### Website
- [x] Rebrand to Nebenkosten-Ninja
- [x] Landing: how-it-works, pricing (0 € / 5 €), FAQ, trust elements
- [x] Footer: Impressum/Datenschutz placeholders, disclaimer (keine Rechtsberatung — RDG)
- [x] ApartmentForm: optional fields (Zugangsdatum der Abrechnung, Nachzahlung €)

### Verify
- [x] All unit tests green (67)
- [x] `npm run build` clean
- [x] Playwright e2e: form flow incl. demo unlock + letter (PDF upload via fixture works in real browser too)

### Docs / business
- [x] README (setup, env, Vercel + Stripe go-live)
- [x] BUSINESS_PLAN.md — money plan (pricing, channels, SEO, projections, legal)

## Review

See final summary in BUSINESS_PLAN.md and README.md. Key decisions:
- Units fix was the critical correctness change; all benchmark comparisons now monthly.
- Deadline + Kabel-TV rules are the highest-"wow" findings (often 3-digit € savings).
- Letter is gated behind payment; analysis stays client-side (zero cost, GDPR-friendly).
- Demo mode keeps the whole flow testable without Stripe keys.
