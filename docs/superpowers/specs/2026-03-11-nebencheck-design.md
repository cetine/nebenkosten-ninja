# NebenCheck — Design Spec

## 1. Product Overview

**NebenCheck** is a free, client-side web app for German renters to verify their Nebenkostenabrechnung (utility cost statement). Users input cost positions manually (or optionally upload a PDF), enter their apartment size, and the app checks amounts against national benchmarks, flags suspicious items, and explains findings in plain German.

This project replaces the existing nebenkosten-ninja (DemCostNinja) project with a radically simpler architecture. The old project's AGENTS.md, docker-compose.yml, backend/, and frontend/ directories will be removed. A fresh Vite project will be created in the same repository root. The old project's evidence-based findings model (page numbers + PDF quotes) does not apply here — NebenCheck uses benchmark comparisons against user-entered data, not PDF-sourced evidence.

### Key Constraints
- **No backend** — all logic runs in the browser
- **No auth, no payment** — free and open
- **Privacy-first** — no data leaves the device
- **German language UI** — de-DE locale, EUR currency, DD.MM.YYYY dates
- **Legal disclaimer** — "Unverbindliche Ersteinschatzung, keine Rechtsberatung"
- **No hype** — no emojis, no "AI"-marketing, no fake testimonials

## 2. Minimal Feature Set

### Day 1 — Core Form + Validation Engine

1. **Cost position form** — All 15 BetrKV categories shown as a checklist. User checks the ones that appear on their statement and enters amounts. Plus an "Andere Position" button to add free-text custom rows (for non-standard items that may appear on the statement). Each row has:
   - Category (pre-filled from checklist, or free-text for custom)
   - Amount (EUR)
   - Optional allocation key (m2, persons, units)

2. **Apartment data input** — m2 living space, number of persons, billing period start date (DD.MM.YYYY), billing period end date (DD.MM.YYYY). The billing period months are calculated automatically from the date range.

3. **Benchmark check engine** — Compare each position's EUR/m2 against Betriebskostenspiegel national averages:
   - Green: within normal range
   - Yellow warning: >130% of national average
   - Red flag: >170% of national average

4. **Results dashboard** — Traffic-light summary per position, total Nebenkosten EUR/m2 vs. national average, flagged items with plain-German explanations

5. **Formal checks** — Billing period >12 months warning, missing common categories hint

### Day 2 — PDF, Export, Polish

6. **Optional PDF upload** — Drop a PDF, extract text client-side with pdfjs-dist, regex-match common Nebenkosten patterns to auto-fill the form

7. **PDF report export** — Download results as PDF (client-side generation with jsPDF)

8. **Pre-filled category checklist** — This is the Day 1 form refined, not a separate form. The CostForm shows all 15 BetrKV categories as a checklist with amount fields. Users check the categories that appear on their statement and enter amounts. They can also add custom "Other" rows for items not in the standard list.

9. **Responsive design** — Mobile-friendly layout

### Explicitly NOT in MVP
- No user accounts or auth
- No payment/Stripe
- No server-side processing
- No city-level benchmarks (national averages only)
- No LLM integration
- No Vorjahresvergleich (year-over-year comparison)
- No Vermieter-Nachricht (landlord letter) template

## 3. Benchmark Data

Static TypeScript file with national averages from the Betriebskostenspiegel.

```ts
type BenchmarkEntry = {
  category: string;           // e.g. "Heizkosten"
  avgPerSqm: number;          // EUR/m2/year national average
  medianPerSqm: number;       // median value
  warningThreshold: number;   // multiplier (1.3 = 130% of avg)
  alertThreshold: number;     // multiplier (1.7 = 170% of avg)
  legalRef?: string;          // e.g. "BetrKV Paragraph 2 Nr. 4"
  description: string;        // plain German explanation
}
```

### Categories (~15, from BetrKV Paragraph 2)

| # | Category | Avg EUR/m2/year | Legal Reference |
|---|----------|-----------------|-----------------|
| 1 | Heizkosten | 1.03 | BetrKV Paragraph 2 Nr. 4a |
| 2 | Warmwasser | 0.27 | BetrKV Paragraph 2 Nr. 5a |
| 3 | Wasser/Abwasser | 0.34 | BetrKV Paragraph 2 Nr. 2, 3 |
| 4 | Grundsteuer | 0.19 | BetrKV Paragraph 2 Nr. 1 |
| 5 | Mullabfuhr | 0.17 | BetrKV Paragraph 2 Nr. 8 |
| 6 | Gebaudereinigung | 0.18 | BetrKV Paragraph 2 Nr. 9 |
| 7 | Gartenpflege | 0.10 | BetrKV Paragraph 2 Nr. 10 |
| 8 | Aufzug | 0.16 | BetrKV Paragraph 2 Nr. 7 |
| 9 | Strassenreinigung | 0.04 | BetrKV Paragraph 2 Nr. 8 |
| 10 | Beleuchtung (Allgemeinflachen) | 0.05 | BetrKV Paragraph 2 Nr. 11 |
| 11 | Schornsteinfeger | 0.04 | BetrKV Paragraph 2 Nr. 12 |
| 12 | Versicherungen | 0.19 | BetrKV Paragraph 2 Nr. 13 |
| 13 | Hausmeister | 0.27 | BetrKV Paragraph 2 Nr. 14 |
| 14 | Gemeinschaftsantenne/Kabel | 0.13 | BetrKV Paragraph 2 Nr. 15a,b |
| 15 | Sonstige Betriebskosten | 0.04 | BetrKV Paragraph 2 Nr. 17 |

Note: Averages are based on the Betriebskostenspiegel 2022/2023 published by the Deutscher Mieterbund (DMB). Source: https://www.mieterbund.de/themen/betriebskostenspiegel. Energy costs (Heizkosten, Warmwasser) have risen significantly since 2022 due to the energy crisis — the values above represent pre-crisis averages and should be noted as conservative baselines in the UI. The exact figures will be verified against the DMB publication before Day 1 implementation begins.

## 4. Validation Rules Engine

Client-side TypeScript module. Each rule is a pure function:

```ts
type CheckResult = {
  category: string;
  status: 'ok' | 'warning' | 'alert';
  message: string;           // plain German, short
  details?: string;          // longer explanation
  legalRef?: string;         // legal reference
}

type UserInput = {
  positions: CostPosition[];
  apartmentSizeSqm: number;
  persons: number;
  billingPeriodStart: string;  // DD.MM.YYYY
  billingPeriodEnd: string;    // DD.MM.YYYY
  billingPeriodMonths: number; // calculated from start/end
}

type CostPosition = {
  category: string;
  customLabel?: string;        // for "Sonstige" / free-text entries
  amount: number;              // EUR total for billing period
  allocationKey?: 'sqm' | 'persons' | 'units';
}

type Rule = (input: UserInput, benchmarks: BenchmarkEntry[]) => CheckResult[];
```

### MVP Rules (6)

1. **perSqmCheck** — Compare each position's EUR/m2 against benchmark. Yellow if >warningThreshold, red if >alertThreshold.

2. **totalCheck** — Sum all positions, compute total EUR/m2, compare against national average total (~2.88 EUR/m2/year).

3. **billingPeriod** — Warn if billing period exceeds 12 months (BGB Paragraph 556 Abs. 3).

4. **nonAllocatable** — Flag positions that are NOT in BetrKV Paragraph 2 and therefore not legally allocatable to tenants (e.g., Verwaltungskosten, Instandhaltung, Reparaturen, Mietausfallwagnis).

5. **missingCategories** — Hint if common mandatory categories (Heizkosten, Wasser, Grundsteuer) are absent from the input.

6. **sonstigeCheck** — Flag "Sonstige Betriebskosten" if present, since these require explicit mention in the rental contract (BetrKV Paragraph 2 Nr. 17). The result card shows actionable guidance: "Pruefen Sie, ob 'Sonstige Betriebskosten' in Ihrem Mietvertrag konkret benannt sind. Ohne vertragliche Vereinbarung sind diese Kosten nicht umlagefaehig."

### Pro-Rata Handling for Partial Billing Periods

If `billingPeriodMonths` < 12 (common for move-in/move-out years), all amounts are annualized before benchmark comparison: `annualizedAmount = amount * 12 / billingPeriodMonths`. The UI clearly shows both the actual and annualized amounts, with a note explaining the conversion.

### Non-Allocatable Items List

Rule #4 `nonAllocatable` applies when the user selects "Andere Position" (free-text category) or when PDF extraction detects a non-standard item. The rule checks against a hardcoded blocklist of non-allocatable cost types:
- Verwaltungskosten
- Instandhaltung / Instandsetzung
- Reparaturen
- Mietausfallwagnis
- Bankgebuehren
- Leerstandskosten

### Form Input Validation

Before running benchmark checks, validate all form inputs. Show inline error messages in German below the relevant field.

| Field | Validation | Error Message |
|-------|-----------|---------------|
| apartmentSizeSqm | Required, >0, <=1000 | "Bitte geben Sie eine gueltige Wohnflaeche ein (1-1000 m2)." |
| persons | Required, >=1, <=20 | "Bitte geben Sie die Anzahl der Personen ein (1-20)." |
| billingPeriodStart | Required, valid date | "Bitte geben Sie ein gueltiges Startdatum ein." |
| billingPeriodEnd | Required, valid date, after start | "Das Enddatum muss nach dem Startdatum liegen." |
| billingPeriodMonths | Calculated, warn if >12 | (handled by billingPeriod rule) |
| position.amount | Required per checked category, >0, <=100000 | "Bitte geben Sie einen gueltigen Betrag ein." |
| positions array | At least 1 position required | "Bitte geben Sie mindestens eine Kostenposition ein." |

The "Abrechnung pruefen" button is disabled until all required fields pass validation.

## 5. PDF Extraction (Optional Feature)

Client-side only using pdfjs-dist (Mozilla PDF.js).

### Strategy
1. Load PDF in browser using pdfjs-dist
2. Extract text content page by page
3. Apply regex patterns to identify cost positions:
   - Match category names (fuzzy: "Heizkosten", "Heizung", "Heizungskosten" all map to Heizkosten)
   - Extract EUR amounts adjacent to recognized categories
   - Extract apartment size if mentioned
4. Present extracted data for user confirmation/editing before running checks
5. No data sent to any server

### Known Limitations
- Scanned PDFs (images) won't work without OCR — display a clear message
- Complex table layouts may not extract cleanly — user can manually correct
- This is a convenience feature, not the primary input method

### Error UX for PDF Extraction
All PDF errors display as an inline warning banner below the PdfUpload drop zone (not a modal or toast). Messages:
- No text found: "Diese PDF scheint gescannt zu sein (Bild). Bitte geben Sie die Positionen manuell ein."
- No positions matched: "Es konnten keine Kostenpositionen erkannt werden. Bitte pruefen Sie die Ergebnisse und ergaenzen Sie fehlende Positionen manuell."
- General error: "Die PDF konnte nicht gelesen werden. Bitte geben Sie die Positionen manuell ein."

## 6. File Structure

```
nebencheck/
  index.html
  package.json
  vite.config.ts
  tsconfig.json
  tailwind.config.ts
  public/
    favicon.svg
  src/
    main.tsx
    App.tsx
    components/
      Layout.tsx              # header, footer, legal disclaimer
      CostForm.tsx            # add/edit cost positions
      ApartmentForm.tsx       # m2, persons, billing period dates
      CategorySelect.tsx      # dropdown with BetrKV categories
      ResultsDashboard.tsx    # traffic light summary
      ResultCard.tsx          # single position result card
      PdfUpload.tsx           # optional PDF drop zone (Day 2)
      ExportButton.tsx        # PDF export button (Day 2)
    engine/
      types.ts                # shared TypeScript types
      benchmarks.ts           # static benchmark data
      rules/
        index.ts              # rule registry, exports all rules
        perSqmCheck.ts
        totalCheck.ts
        billingPeriod.ts
        nonAllocatable.ts
        missingCategories.ts
        sonstigeCheck.ts
      runChecks.ts            # orchestrates all rules against input
      __tests__/
        perSqmCheck.test.ts
        totalCheck.test.ts
        billingPeriod.test.ts
        nonAllocatable.test.ts
        missingCategories.test.ts
        sonstigeCheck.test.ts
        runChecks.test.ts
    pdf/
      extractPositions.ts     # pdfjs-dist text extraction + parsing
    export/
      generateReport.ts       # jsPDF report generation
    i18n/
      de.ts                   # all German UI strings
```

## 7. Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Framework | React 19 | UI components |
| Build | Vite | Fast dev + build |
| Language | TypeScript | Type safety |
| Styling | Tailwind CSS v4 | Utility-first CSS |
| PDF read | pdfjs-dist | Client-side PDF text extraction (lazy-loaded) |
| PDF write | jsPDF | Client-side PDF report generation (lazy-loaded) |
| State | React useState/useReducer | No external state library needed |
| Testing | Vitest | Unit tests for validation rules |
| Routing | None | Single page with form and results sections |
| Deployment | Vercel (static) | Build: `npm run build`, output: `dist/` |

## 8. UI Flow

```
[Landing / Hero]
  - "Prufe deine Nebenkostenabrechnung"
  - Brief explanation + legal disclaimer
  - "Jetzt prufen" button
      |
      v
[Input Form]
  - Apartment data (m2, persons, billing period start/end)
  - Cost positions (add rows, select category, enter amount)
  - Optional: "PDF hochladen" drop zone
  - "Abrechnung prufen" button
      |
      v
[Results Dashboard]
  - Total summary (total EUR/m2 vs. average)
  - Per-position traffic light cards
  - Flagged items with explanations
  - "Als PDF herunterladen" button
  - "Neue Abrechnung prufen" reset button
```

## 9. 2-Day Build Plan

### Day 1: Core Form + Validation Engine (8h)

| Block | Duration | Tasks |
|-------|----------|-------|
| Morning | 2h | Project scaffold: Vite + React + TS + Tailwind. Create types.ts, benchmarks.ts with all 15 categories. Set up Layout component with header/footer/disclaimer. |
| Midday | 2h | Build ApartmentForm (m2, persons, year inputs). Build CostForm with add/remove rows. Build CategorySelect dropdown with all BetrKV categories. Wire state management in App.tsx. |
| Afternoon | 2h | Implement all 6 validation rules as pure functions. Build runChecks orchestrator. Write Vitest unit tests for all rules (normal, boundary, edge cases). |
| Evening | 2h | Build ResultsDashboard and ResultCard components. Wire form submission to engine to results. Style with Tailwind. End-to-end smoke test. |

### Day 2: PDF, Export, Polish (8h)

| Block | Duration | Tasks |
|-------|----------|-------|
| Morning | 2h | Integrate pdfjs-dist. Build extractPositions.ts with regex patterns for German Nebenkosten PDFs. Build PdfUpload component with drag-and-drop. |
| Midday | 2h | Build generateReport.ts with jsPDF. Build ExportButton component. Test PDF output formatting. |
| Afternoon | 2h | Responsive design pass (mobile-first). Accessibility basics (labels, contrast, focus states). Error handling for edge cases (empty form, negative amounts, missing data). |
| Evening | 2h | Deploy to Vercel. Write README. Smoke test on mobile. Final polish. |

## 10. Non-Functional Requirements

- **Performance:** All checks run in <100ms. PDF extraction <3s for typical documents.
- **Bundle size:** Target <200KB gzipped for initial page load. pdfjs-dist (~800KB+ gzipped including worker) and jsPDF are lazy-loaded on demand — they are only fetched when the user clicks "PDF hochladen" or "Als PDF herunterladen" respectively.
- **Accessibility:** WCAG 2.1 AA basics — labels, contrast, keyboard navigation.
- **Browser support:** Modern browsers (Chrome, Firefox, Safari, Edge — last 2 versions).
- **No analytics/tracking in MVP** — can add privacy-friendly analytics later.
- **Testing:** All 6 validation rules have Vitest unit tests. Tests cover normal values, boundary values (exactly at threshold), and edge cases (0 m2, partial periods, empty positions).

## 11. Future Considerations (Post-MVP)

Not part of the 2-day build, but worth noting for architecture decisions:
- City-level benchmarks
- Year-over-year comparison (upload 2 years)
- Landlord letter template generator
- AI-powered PDF extraction (optional backend)
- User accounts + history
- Monetization (freemium or pay-per-check)
