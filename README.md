# Nebenkosten-Ninja 🥷

Freemium web app that checks German Nebenkostenabrechnungen (utility cost statements).
Free instant check, **5 € one-time** unlock for the full report + objection letter.

## How it works

```
Browser (everything client-side, zero cost per check)
├── PDF upload → pdfjs-dist text extraction → regex parser prefills the form
├── Rule engine (8 checks):
│   ├── Per-category benchmark vs. Betriebskostenspiegel (€/m²/month)
│   ├── Total vs. expected sum of present categories
│   ├── Non-allocatable items (Verwaltung, Reparaturen, … — BetrKV §2)
│   ├── 12-month delivery deadline (§556 Abs. 3 BGB → Nachforderung invalid)
│   ├── Kabel-TV ban since 01.07.2024 (TKG amendment, pro-rata)
│   ├── Billing period > 12 months, "Sonstige" contract requirement, missing categories
│   └── Saving potential in € per finding + Ninja-Score (0–100)
├── Free tier: score, issue counts, total saving potential
└── Paid tier (5 €): every finding in detail + generated Widerspruchsbrief (§556/§259 BGB)

Serverless (Vercel /api, only for payment)
├── POST /api/checkout  → creates Stripe Checkout session (5 €, one-time)
└── POST /api/verify    → verifies payment_status === 'paid'
```

No database. No accounts. Statements never leave the browser (GDPR selling point).
Without `STRIPE_SECRET_KEY` the API runs in **demo mode** (instant fake success) so the
whole flow works locally and in e2e tests.

## Development

```bash
npm install
npm run dev        # Vite + local /api middleware (demo mode)
npm test           # 67 unit tests (vitest)
npm run lint
npm run build
```

E2E (Playwright, includes real PDF extraction + demo checkout round-trip):

```bash
python3 ~/.claude/skills/webapp-testing/scripts/with_server.py \
  --server "npm run dev" --port 5173 -- python3 e2e/test_flow.py
```

## Go-live checklist

1. **Stripe**: create account → get live secret key → `vercel env add STRIPE_SECRET_KEY`.
2. **Deploy**: `vercel --prod` (Vite is auto-detected; `/api/*.ts` become functions).
3. **Domain**: nebenkosten-ninja.de (point at Vercel).
4. **Impressum/Datenschutz**: fill the placeholders in `src/components/Layout.tsx`
   (legally required in Germany — name, address, contact email).
5. **Widerrufsrecht**: in Stripe Checkout settings, enable the consent text for digital
   content ("sofortige Bereitstellung, Erlöschen des Widerrufsrechts") or honor the
   14-day money-back promise from the FAQ (recommended anyway).
6. Optional: Plausible/umami analytics (cookieless, no banner needed).

See `BUSINESS_PLAN.md` for pricing, channels and revenue projections.

## Key files

| Path | Purpose |
|---|---|
| `src/engine/rules/` | One file per check, pure functions, fully tested |
| `src/engine/benchmarks.ts` | Betriebskostenspiegel averages (€/m²/**month**) |
| `src/engine/summarize.ts` | Score + saving potential aggregation |
| `src/pdf/parseStatementText.ts` | Pure regex parser (testable without a browser) |
| `src/letter/generateLetter.ts` | Widerspruchsbrief generator |
| `api/_lib/core.ts` | Stripe checkout/verify + demo fallback |
| `src/components/ResultsDashboard.tsx` | Freemium gating (blur + paywall) |

## Disclaimer

Automated plausibility check, **not** legal advice (RDG). The UI says so prominently.
