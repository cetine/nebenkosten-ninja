# NebenCheck Implementation Plan

> **For agentic workers:** REQUIRED: Use superpowers:subagent-driven-development (if subagents available) or superpowers:executing-plans to implement this plan. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a client-side React web app for German renters to verify their Nebenkostenabrechnung against national benchmarks, with optional PDF upload and PDF report export.

**Architecture:** Pure client-side SPA. React 19 + Vite + TypeScript + Tailwind CSS v4. All validation logic runs in the browser as pure functions. No backend. PDF features (read/write) are lazy-loaded. Deployed as a static site to Vercel.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind CSS v4, Vitest, pdfjs-dist (lazy), jsPDF (lazy)

**Spec:** `docs/superpowers/specs/2026-03-11-nebencheck-design.md`

**Spec deviations (intentional):**
- `CategorySelect.tsx` from spec is folded into `CostForm.tsx` as a checklist (better UX than a dropdown).
- `tailwind.config.ts` from spec file structure is not needed — Tailwind v4 uses CSS-based config via `@import "tailwindcss"`.
- Spec says "disabled submit button until validation passes" — we use click-to-validate instead (simpler, avoids real-time validation complexity in MVP). Errors show inline on submit.
- Allocation key UI is deferred from MVP — the types support it but the form omits it. Most Abrechnungen use m2 by default and it adds form clutter without much value for the initial check.

---

## Chunk 1: Project Scaffold + Types + Benchmarks (Tasks 1-3)

### Task 1: Clean old project and scaffold Vite + React + TS + Tailwind

**Files:**
- Remove: `AGENTS.md`, `Makefile`, `README.md`, `docker-compose.yml`, `backend/`, `data/`, `frontend/`, `samples/`, `.next/`
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/app.css`, `public/favicon.svg`

- [ ] **Step 1: Remove old project files**

```bash
cd /Users/ece/Projects/nebenkosten-ninja
rm -rf AGENTS.md Makefile README.md docker-compose.yml backend/ data/ frontend/ samples/ .next/
```

- [ ] **Step 2: Scaffold Vite project**

```bash
cd /Users/ece/Projects/nebenkosten-ninja
npm create vite@latest . -- --template react-ts
```

If prompted about existing files, confirm overwrite. This creates `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/App.css`, `src/index.css`, `src/vite-env.d.ts`, `public/vite.svg`.

- [ ] **Step 3: Install Tailwind CSS v4**

```bash
npm install
npm install tailwindcss @tailwindcss/vite
```

- [ ] **Step 4: Configure Vite for Tailwind**

Replace `vite.config.ts` with:

```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
})
```

- [ ] **Step 5: Set up Tailwind CSS entry point**

Replace `src/index.css` with:

```css
@import "tailwindcss";
```

Remove `src/App.css` (we'll use Tailwind utility classes).

- [ ] **Step 6: Install Vitest**

```bash
npm install -D vitest
```

Add to `package.json` scripts:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 7: Clean up boilerplate**

Replace `src/App.tsx` with:

```tsx
function App() {
  return (
    <div className="min-h-screen bg-gray-50">
      <h1 className="text-2xl font-bold text-center py-8">NebenCheck</h1>
    </div>
  )
}

export default App
```

Replace `src/main.tsx` with:

```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

Update `index.html` title to `NebenCheck — Nebenkostenabrechnung pruefen`.

Remove `src/assets/` directory and `public/vite.svg`.

- [ ] **Step 8: Verify dev server starts**

```bash
npm run dev
```

Expected: Vite dev server starts, shows "NebenCheck" heading at localhost:5173.

- [ ] **Step 9: Update .gitignore**

Replace `.gitignore` with:

```
node_modules/
dist/
.DS_Store
*.local
```

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "chore: scaffold NebenCheck with Vite + React 19 + TS + Tailwind v4

Remove old nebenkosten-ninja project files and replace with fresh
Vite + React + TypeScript + Tailwind CSS v4 scaffold."
```

---

### Task 2: Define shared types and German strings

**Files:**
- Create: `src/engine/types.ts`
- Create: `src/i18n/de.ts`

- [ ] **Step 1: Create types file**

Create `src/engine/types.ts`:

```ts
export type BenchmarkEntry = {
  id: string;
  category: string;
  avgPerSqm: number;
  medianPerSqm: number;
  warningThreshold: number;
  alertThreshold: number;
  legalRef?: string;
  description: string;
};

export type CostPosition = {
  id: string;
  category: string;
  customLabel?: string;
  amount: number;
  allocationKey?: 'sqm' | 'persons' | 'units';
};

export type UserInput = {
  positions: CostPosition[];
  apartmentSizeSqm: number;
  persons: number;
  billingPeriodStart: string;
  billingPeriodEnd: string;
  billingPeriodMonths: number;
};

export type CheckStatus = 'ok' | 'warning' | 'alert';

export type CheckResult = {
  category: string;
  status: CheckStatus;
  message: string;
  details?: string;
  legalRef?: string;
  actualPerSqm?: number;
  annualizedPerSqm?: number;
  benchmarkPerSqm?: number;
};

export type ValidationError = {
  field: string;
  message: string;
};

export type Rule = (input: UserInput, benchmarks: BenchmarkEntry[]) => CheckResult[];
```

- [ ] **Step 2: Create German strings file**

Create `src/i18n/de.ts`:

```ts
export const de = {
  app: {
    title: 'NebenCheck',
    subtitle: 'Nebenkostenabrechnung pruefen',
    heroText: 'Pruefen Sie Ihre Nebenkostenabrechnung kostenlos und anonym. Alle Daten bleiben in Ihrem Browser.',
    disclaimer: 'Unverbindliche Ersteinschaetzung, keine Rechtsberatung. Ergebnisse sind heuristisch und ohne Gewaehr.',
    ctaButton: 'Jetzt pruefen',
  },
  form: {
    apartmentTitle: 'Wohnungsdaten',
    sizeSqm: 'Wohnflaeche (m\u00B2)',
    persons: 'Anzahl Personen',
    billingStart: 'Abrechnungszeitraum von',
    billingEnd: 'Abrechnungszeitraum bis',
    positionsTitle: 'Kostenpositionen',
    amount: 'Betrag (EUR)',
    allocationKey: 'Umlageschluessel',
    allocationKeys: {
      sqm: 'nach Flaeche (m\u00B2)',
      persons: 'nach Personen',
      units: 'nach Einheiten',
    },
    addCustomPosition: 'Andere Position hinzufuegen',
    customLabel: 'Bezeichnung',
    submitButton: 'Abrechnung pruefen',
    resetButton: 'Neue Abrechnung pruefen',
    pdfUpload: 'PDF hochladen (optional)',
    pdfUploadHint: 'Ziehen Sie Ihre Abrechnung hierher oder klicken Sie zum Hochladen.',
  },
  validation: {
    sizeSqmRequired: 'Bitte geben Sie eine gueltige Wohnflaeche ein (1\u20131000 m\u00B2).',
    personsRequired: 'Bitte geben Sie die Anzahl der Personen ein (1\u201320).',
    billingStartRequired: 'Bitte geben Sie ein gueltiges Startdatum ein.',
    billingEndRequired: 'Das Enddatum muss nach dem Startdatum liegen.',
    amountRequired: 'Bitte geben Sie einen gueltigen Betrag ein.',
    positionsRequired: 'Bitte geben Sie mindestens eine Kostenposition ein.',
    customLabelRequired: 'Bitte geben Sie eine Bezeichnung ein.',
  },
  results: {
    title: 'Ergebnis',
    totalSummary: 'Gesamt',
    perSqmLabel: 'EUR/m\u00B2/Jahr',
    nationalAverage: 'Bundesdurchschnitt',
    yourValue: 'Ihr Wert',
    annualizedNote: 'Hochgerechnet auf 12 Monate (Ihr Abrechnungszeitraum: {months} Monate).',
    statusOk: 'Im normalen Bereich',
    statusWarning: 'Ueberdurchschnittlich',
    statusAlert: 'Deutlich ueberdurchschnittlich',
    exportPdf: 'Als PDF herunterladen',
    alertCount: '{count} Auffaelligkeiten',
    warningCount: '{count} Hinweise',
    noIssues: 'Keine Auffaelligkeiten',
  },
  pdf: {
    noTextFound: 'Diese PDF scheint gescannt zu sein (Bild). Bitte geben Sie die Positionen manuell ein.',
    noPositionsFound: 'Es konnten keine Kostenpositionen erkannt werden. Bitte pruefen Sie die Ergebnisse und ergaenzen Sie fehlende Positionen manuell.',
    generalError: 'Die PDF konnte nicht gelesen werden. Bitte geben Sie die Positionen manuell ein.',
  },
  rules: {
    billingPeriodTooLong: 'Der Abrechnungszeitraum betraegt {months} Monate. Die Abrechnung muss spaetestens 12 Monate nach Ende des Abrechnungszeitraums erfolgen.',
    billingPeriodTooLongDetails: 'Gemaess BGB \u00A7556 Abs. 3 muss die Abrechnung innerhalb von 12 Monaten nach Ende des Abrechnungszeitraums zugestellt werden. Ein Abrechnungszeitraum ueber 12 Monate ist unueblich und pruefenswert.',
    nonAllocatable: '"{label}" ist moeglicherweise nicht umlagefaehig.',
    nonAllocatableDetails: 'Kosten wie Verwaltung, Instandhaltung und Reparaturen sind gemaess BetrKV nicht auf Mieter umlegbar.',
    missingCategory: 'Die Position "{category}" fehlt in Ihrer Abrechnung.',
    missingCategoryDetails: 'Diese Kostenart ist ueblich und fehlt moeglicherweise. Pruefen Sie, ob sie separat abgerechnet wird.',
    sonstigeWarning: '"Sonstige Betriebskosten" erfordern eine vertragliche Vereinbarung.',
    sonstigeWarningDetails: 'Pruefen Sie, ob "Sonstige Betriebskosten" in Ihrem Mietvertrag konkret benannt sind. Ohne vertragliche Vereinbarung sind diese Kosten nicht umlagefaehig.',
    aboveAverage: '"{category}" liegt {percent}% ueber dem Bundesdurchschnitt.',
    aboveAverageDetails: 'Der Bundesdurchschnitt liegt bei {avg} EUR/m\u00B2/Jahr. Ihr Wert: {actual} EUR/m\u00B2/Jahr.',
    withinRange: '"{category}" liegt im normalen Bereich.',
    totalAboveAverage: 'Ihre Gesamtnebenkosten liegen {percent}% ueber dem Bundesdurchschnitt.',
    totalWithinRange: 'Ihre Gesamtnebenkosten liegen im normalen Bereich.',
  },
} as const;
```

- [ ] **Step 3: Commit**

```bash
git add src/engine/types.ts src/i18n/de.ts
git commit -m "feat: add shared types and German i18n strings"
```

---

### Task 3: Create benchmark data

**Files:**
- Create: `src/engine/benchmarks.ts`

- [ ] **Step 1: Create benchmarks file**

Create `src/engine/benchmarks.ts`:

```ts
import type { BenchmarkEntry } from './types';

export const BENCHMARKS: BenchmarkEntry[] = [
  {
    id: 'heizkosten',
    category: 'Heizkosten',
    avgPerSqm: 1.03,
    medianPerSqm: 0.90,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 4a',
    description: 'Kosten des Betriebs der zentralen Heizungsanlage',
  },
  {
    id: 'warmwasser',
    category: 'Warmwasser',
    avgPerSqm: 0.27,
    medianPerSqm: 0.22,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 5a',
    description: 'Kosten der Warmwasserversorgung',
  },
  {
    id: 'wasser_abwasser',
    category: 'Wasser/Abwasser',
    avgPerSqm: 0.34,
    medianPerSqm: 0.30,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 2, 3',
    description: 'Kosten der Wasserversorgung und Entwaesserung',
  },
  {
    id: 'grundsteuer',
    category: 'Grundsteuer',
    avgPerSqm: 0.19,
    medianPerSqm: 0.17,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 1',
    description: 'Laufende oeffentliche Lasten des Grundstuecks',
  },
  {
    id: 'muellabfuhr',
    category: 'Muellabfuhr',
    avgPerSqm: 0.17,
    medianPerSqm: 0.15,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 8',
    description: 'Kosten der Muellbeseitigung',
  },
  {
    id: 'gebaeudereinigung',
    category: 'Gebaeudereinigung',
    avgPerSqm: 0.18,
    medianPerSqm: 0.16,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 9',
    description: 'Kosten der Gebaeudereinigung und Ungezieferbekaempfung',
  },
  {
    id: 'gartenpflege',
    category: 'Gartenpflege',
    avgPerSqm: 0.10,
    medianPerSqm: 0.08,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 10',
    description: 'Kosten der Gartenpflege',
  },
  {
    id: 'aufzug',
    category: 'Aufzug',
    avgPerSqm: 0.16,
    medianPerSqm: 0.14,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 7',
    description: 'Kosten des Betriebs des Personen- oder Lastenaufzugs',
  },
  {
    id: 'strassenreinigung',
    category: 'Strassenreinigung',
    avgPerSqm: 0.04,
    medianPerSqm: 0.03,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 8',
    description: 'Kosten der Strassenreinigung und des Winterdienstes',
  },
  {
    id: 'beleuchtung',
    category: 'Beleuchtung (Allgemeinflaechen)',
    avgPerSqm: 0.05,
    medianPerSqm: 0.04,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 11',
    description: 'Kosten der Beleuchtung gemeinsam genutzter Gebaeudeteile',
  },
  {
    id: 'schornsteinfeger',
    category: 'Schornsteinfeger',
    avgPerSqm: 0.04,
    medianPerSqm: 0.03,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 12',
    description: 'Kosten der Schornsteinreinigung',
  },
  {
    id: 'versicherungen',
    category: 'Versicherungen',
    avgPerSqm: 0.19,
    medianPerSqm: 0.17,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 13',
    description: 'Kosten der Sach- und Haftpflichtversicherung',
  },
  {
    id: 'hausmeister',
    category: 'Hausmeister',
    avgPerSqm: 0.27,
    medianPerSqm: 0.23,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 14',
    description: 'Kosten fuer den Hauswart',
  },
  {
    id: 'kabelanschluss',
    category: 'Gemeinschaftsantenne/Kabel',
    avgPerSqm: 0.13,
    medianPerSqm: 0.11,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 15a,b',
    description: 'Kosten des Betriebs der Gemeinschafts-Antennenanlage oder Kabelanschluss',
  },
  {
    id: 'sonstige',
    category: 'Sonstige Betriebskosten',
    avgPerSqm: 0.04,
    medianPerSqm: 0.03,
    warningThreshold: 1.3,
    alertThreshold: 1.7,
    legalRef: 'BetrKV \u00A72 Nr. 17',
    description: 'Sonstige Betriebskosten, die im Mietvertrag vereinbart sind',
  },
];

export const NON_ALLOCATABLE_KEYWORDS = [
  'verwaltungskosten',
  'verwaltung',
  'instandhaltung',
  'instandsetzung',
  'reparatur',
  'reparaturen',
  'mietausfallwagnis',
  'bankgebuehren',
  'bankgebuhren',
  'leerstandskosten',
  'leerstand',
];

export const TOTAL_AVG_PER_SQM = 2.88;

export function findBenchmark(category: string): BenchmarkEntry | undefined {
  return BENCHMARKS.find(b => b.category === category);
}
```

- [ ] **Step 2: Commit**

```bash
git add src/engine/benchmarks.ts
git commit -m "feat: add benchmark data from Betriebskostenspiegel 2022/2023"
```

---

## Chunk 2: Validation Rules + Tests (Tasks 4-10)

### Task 4: Implement perSqmCheck rule

**Files:**
- Create: `src/engine/rules/perSqmCheck.ts`
- Create: `src/engine/__tests__/perSqmCheck.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/engine/__tests__/perSqmCheck.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { perSqmCheck } from '../rules/perSqmCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(category: string, amount: number, sqm: number, months = 12): UserInput {
  return {
    positions: [{ id: '1', category, amount }],
    apartmentSizeSqm: sqm,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: months === 12 ? '31.12.2024' : '30.06.2024',
    billingPeriodMonths: months,
  };
}

describe('perSqmCheck', () => {
  it('returns ok for amount within normal range', () => {
    // Heizkosten avg 1.03/sqm, 80sqm => 82.40 is normal
    const results = perSqmCheck(makeInput('Heizkosten', 80, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
  });

  it('returns warning when above warning threshold (130%)', () => {
    // Heizkosten avg 1.03/sqm, 80sqm * 1.03 * 1.4 = 115.36
    const results = perSqmCheck(makeInput('Heizkosten', 116, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
  });

  it('returns alert when above alert threshold (170%)', () => {
    // Heizkosten avg 1.03/sqm, 80sqm * 1.03 * 1.8 = 148.32
    const results = perSqmCheck(makeInput('Heizkosten', 150, 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('annualizes amounts for partial billing periods', () => {
    // 6 months, 40 EUR => annualized 80 EUR, 80sqm => 1.0/sqm (ok)
    const results = perSqmCheck(makeInput('Heizkosten', 40, 80, 6), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
    expect(results[0].annualizedPerSqm).toBeCloseTo(1.0);
  });

  it('skips positions with no matching benchmark (custom categories)', () => {
    const results = perSqmCheck(makeInput('Verwaltungskosten', 100, 80), BENCHMARKS);
    expect(results).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/engine/__tests__/perSqmCheck.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Write implementation**

Create `src/engine/rules/perSqmCheck.ts`:

```ts
import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { findBenchmark } from '../benchmarks';
import { de } from '../../i18n/de';

export function perSqmCheck(input: UserInput, benchmarks: BenchmarkEntry[]): CheckResult[] {
  const results: CheckResult[] = [];

  for (const pos of input.positions) {
    const benchmark = findBenchmark(pos.category);
    if (!benchmark) continue;

    const annualizedAmount = input.billingPeriodMonths < 12
      ? pos.amount * 12 / input.billingPeriodMonths
      : pos.amount;

    const perSqm = annualizedAmount / input.apartmentSizeSqm;
    const ratio = perSqm / benchmark.avgPerSqm;
    const percent = Math.round((ratio - 1) * 100);

    let status: 'ok' | 'warning' | 'alert';
    let message: string;

    if (ratio > benchmark.alertThreshold) {
      status = 'alert';
      message = de.rules.aboveAverage
        .replace('{category}', pos.category)
        .replace('{percent}', String(percent));
    } else if (ratio > benchmark.warningThreshold) {
      status = 'warning';
      message = de.rules.aboveAverage
        .replace('{category}', pos.category)
        .replace('{percent}', String(percent));
    } else {
      status = 'ok';
      message = de.rules.withinRange.replace('{category}', pos.category);
    }

    results.push({
      category: pos.category,
      status,
      message,
      details: status !== 'ok'
        ? de.rules.aboveAverageDetails
            .replace('{avg}', benchmark.avgPerSqm.toFixed(2))
            .replace('{actual}', perSqm.toFixed(2))
        : undefined,
      legalRef: benchmark.legalRef,
      actualPerSqm: perSqm,
      annualizedPerSqm: input.billingPeriodMonths < 12 ? perSqm : undefined,
      benchmarkPerSqm: benchmark.avgPerSqm,
    });
  }

  return results;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run src/engine/__tests__/perSqmCheck.test.ts
```

Expected: All 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/rules/perSqmCheck.ts src/engine/__tests__/perSqmCheck.test.ts
git commit -m "feat: add perSqmCheck rule with tests"
```

---

### Task 5: Implement totalCheck rule

**Files:**
- Create: `src/engine/rules/totalCheck.ts`
- Create: `src/engine/__tests__/totalCheck.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/engine/__tests__/totalCheck.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { totalCheck } from '../rules/totalCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(amounts: number[], sqm: number, months = 12): UserInput {
  return {
    positions: amounts.map((a, i) => ({ id: String(i), category: `Cat${i}`, amount: a })),
    apartmentSizeSqm: sqm,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: months,
  };
}

describe('totalCheck', () => {
  it('returns ok when total is within normal range', () => {
    // 2.88 * 80 = 230.40 avg. Use 200.
    const results = totalCheck(makeInput([100, 50, 50], 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
  });

  it('returns warning when total exceeds 130% of avg', () => {
    // 2.88 * 80 * 1.35 = 311.04. Use 320.
    const results = totalCheck(makeInput([200, 80, 40], 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
  });

  it('returns alert when total exceeds 170% of avg', () => {
    // 2.88 * 80 * 1.75 = 403.20. Use 420.
    const results = totalCheck(makeInput([300, 80, 40], 80), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('annualizes for partial periods', () => {
    // 6 months, 100 EUR total => annualized 200 EUR, 80sqm => 2.5/sqm (ok)
    const results = totalCheck(makeInput([60, 40], 80, 6), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('ok');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/engine/__tests__/totalCheck.test.ts
```

Expected: FAIL.

- [ ] **Step 3: Write implementation**

Create `src/engine/rules/totalCheck.ts`:

```ts
import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { TOTAL_AVG_PER_SQM } from '../benchmarks';
import { de } from '../../i18n/de';

const WARNING_THRESHOLD = 1.3;
const ALERT_THRESHOLD = 1.7;

export function totalCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const totalAmount = input.positions.reduce((sum, p) => sum + p.amount, 0);
  const annualized = input.billingPeriodMonths < 12
    ? totalAmount * 12 / input.billingPeriodMonths
    : totalAmount;
  const perSqm = annualized / input.apartmentSizeSqm;
  const ratio = perSqm / TOTAL_AVG_PER_SQM;
  const percent = Math.round((ratio - 1) * 100);

  let status: 'ok' | 'warning' | 'alert';
  let message: string;

  if (ratio > ALERT_THRESHOLD) {
    status = 'alert';
    message = de.rules.totalAboveAverage.replace('{percent}', String(percent));
  } else if (ratio > WARNING_THRESHOLD) {
    status = 'warning';
    message = de.rules.totalAboveAverage.replace('{percent}', String(percent));
  } else {
    status = 'ok';
    message = de.rules.totalWithinRange;
  }

  return [{
    category: '_total',
    status,
    message,
    actualPerSqm: perSqm,
    annualizedPerSqm: input.billingPeriodMonths < 12 ? perSqm : undefined,
    benchmarkPerSqm: TOTAL_AVG_PER_SQM,
  }];
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run src/engine/__tests__/totalCheck.test.ts
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/rules/totalCheck.ts src/engine/__tests__/totalCheck.test.ts
git commit -m "feat: add totalCheck rule with tests"
```

---

### Task 6: Implement billingPeriod rule

**Files:**
- Create: `src/engine/rules/billingPeriod.ts`
- Create: `src/engine/__tests__/billingPeriod.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/engine/__tests__/billingPeriod.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { billingPeriodCheck } from '../rules/billingPeriod';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(months: number): UserInput {
  return {
    positions: [{ id: '1', category: 'Heizkosten', amount: 100 }],
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: months,
  };
}

describe('billingPeriodCheck', () => {
  it('returns empty for 12-month period', () => {
    const results = billingPeriodCheck(makeInput(12), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('returns empty for period under 12 months', () => {
    const results = billingPeriodCheck(makeInput(8), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('returns warning for period over 12 months', () => {
    const results = billingPeriodCheck(makeInput(14), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
    expect(results[0].legalRef).toContain('556');
  });

  it('returns warning for exactly 13 months', () => {
    const results = billingPeriodCheck(makeInput(13), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/engine/__tests__/billingPeriod.test.ts
```

- [ ] **Step 3: Write implementation**

Create `src/engine/rules/billingPeriod.ts`:

```ts
import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { de } from '../../i18n/de';

export function billingPeriodCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  if (input.billingPeriodMonths <= 12) return [];

  return [{
    category: '_billingPeriod',
    status: 'warning',
    message: de.rules.billingPeriodTooLong.replace('{months}', String(input.billingPeriodMonths)),
    details: de.rules.billingPeriodTooLongDetails,
    legalRef: 'BGB \u00A7556 Abs. 3',
  }];
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run src/engine/__tests__/billingPeriod.test.ts
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/rules/billingPeriod.ts src/engine/__tests__/billingPeriod.test.ts
git commit -m "feat: add billingPeriod rule with tests"
```

---

### Task 7: Implement nonAllocatable rule

**Files:**
- Create: `src/engine/rules/nonAllocatable.ts`
- Create: `src/engine/__tests__/nonAllocatable.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/engine/__tests__/nonAllocatable.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { nonAllocatableCheck } from '../rules/nonAllocatable';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(category: string, customLabel?: string): UserInput {
  return {
    positions: [{ id: '1', category, customLabel, amount: 100 }],
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
  };
}

describe('nonAllocatableCheck', () => {
  it('returns empty for standard BetrKV categories', () => {
    const results = nonAllocatableCheck(makeInput('Heizkosten'), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('flags Verwaltungskosten as non-allocatable', () => {
    const results = nonAllocatableCheck(makeInput('_custom', 'Verwaltungskosten'), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('flags Instandhaltung (case-insensitive)', () => {
    const results = nonAllocatableCheck(makeInput('_custom', 'instandhaltung'), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('flags Reparaturen', () => {
    const results = nonAllocatableCheck(makeInput('_custom', 'Reparaturen Heizung'), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('alert');
  });

  it('does not flag unknown custom labels', () => {
    const results = nonAllocatableCheck(makeInput('_custom', 'Winterdienst extra'), BENCHMARKS);
    expect(results).toHaveLength(0);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/engine/__tests__/nonAllocatable.test.ts
```

- [ ] **Step 3: Write implementation**

Create `src/engine/rules/nonAllocatable.ts`:

```ts
import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { NON_ALLOCATABLE_KEYWORDS, findBenchmark } from '../benchmarks';
import { de } from '../../i18n/de';

export function nonAllocatableCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const results: CheckResult[] = [];

  for (const pos of input.positions) {
    // Skip standard BetrKV categories
    if (findBenchmark(pos.category)) continue;

    const label = (pos.customLabel ?? pos.category).toLowerCase();
    const isNonAllocatable = NON_ALLOCATABLE_KEYWORDS.some(kw => label.includes(kw));

    if (isNonAllocatable) {
      results.push({
        category: pos.customLabel ?? pos.category,
        status: 'alert',
        message: de.rules.nonAllocatable.replace('{label}', pos.customLabel ?? pos.category),
        details: de.rules.nonAllocatableDetails,
        legalRef: 'BetrKV \u00A72',
      });
    }
  }

  return results;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run src/engine/__tests__/nonAllocatable.test.ts
```

Expected: All 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/rules/nonAllocatable.ts src/engine/__tests__/nonAllocatable.test.ts
git commit -m "feat: add nonAllocatable rule with tests"
```

---

### Task 8: Implement missingCategories rule

**Files:**
- Create: `src/engine/rules/missingCategories.ts`
- Create: `src/engine/__tests__/missingCategories.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/engine/__tests__/missingCategories.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { missingCategoriesCheck } from '../rules/missingCategories';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(categories: string[]): UserInput {
  return {
    positions: categories.map((c, i) => ({ id: String(i), category: c, amount: 100 })),
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
  };
}

describe('missingCategoriesCheck', () => {
  it('returns empty when all common categories present', () => {
    const results = missingCategoriesCheck(
      makeInput(['Heizkosten', 'Wasser/Abwasser', 'Grundsteuer']),
      BENCHMARKS,
    );
    expect(results).toHaveLength(0);
  });

  it('flags missing Heizkosten', () => {
    const results = missingCategoriesCheck(
      makeInput(['Wasser/Abwasser', 'Grundsteuer']),
      BENCHMARKS,
    );
    const heiz = results.find(r => r.category === 'Heizkosten');
    expect(heiz).toBeDefined();
    expect(heiz!.status).toBe('warning');
  });

  it('flags all three when none present', () => {
    const results = missingCategoriesCheck(makeInput(['Aufzug']), BENCHMARKS);
    expect(results).toHaveLength(3);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/engine/__tests__/missingCategories.test.ts
```

- [ ] **Step 3: Write implementation**

Create `src/engine/rules/missingCategories.ts`:

```ts
import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { de } from '../../i18n/de';

const COMMON_CATEGORIES = ['Heizkosten', 'Wasser/Abwasser', 'Grundsteuer'];

export function missingCategoriesCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const present = new Set(input.positions.map(p => p.category));

  return COMMON_CATEGORIES
    .filter(cat => !present.has(cat))
    .map(cat => ({
      category: cat,
      status: 'warning' as const,
      message: de.rules.missingCategory.replace('{category}', cat),
      details: de.rules.missingCategoryDetails,
    }));
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run src/engine/__tests__/missingCategories.test.ts
```

Expected: All 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/rules/missingCategories.ts src/engine/__tests__/missingCategories.test.ts
git commit -m "feat: add missingCategories rule with tests"
```

---

### Task 9: Implement sonstigeCheck rule

**Files:**
- Create: `src/engine/rules/sonstigeCheck.ts`
- Create: `src/engine/__tests__/sonstigeCheck.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/engine/__tests__/sonstigeCheck.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { sonstigeCheck } from '../rules/sonstigeCheck';
import { BENCHMARKS } from '../benchmarks';
import type { UserInput } from '../types';

function makeInput(categories: string[]): UserInput {
  return {
    positions: categories.map((c, i) => ({ id: String(i), category: c, amount: 50 })),
    apartmentSizeSqm: 80,
    persons: 2,
    billingPeriodStart: '01.01.2024',
    billingPeriodEnd: '31.12.2024',
    billingPeriodMonths: 12,
  };
}

describe('sonstigeCheck', () => {
  it('returns empty when no Sonstige position', () => {
    const results = sonstigeCheck(makeInput(['Heizkosten']), BENCHMARKS);
    expect(results).toHaveLength(0);
  });

  it('returns warning when Sonstige Betriebskosten present', () => {
    const results = sonstigeCheck(makeInput(['Heizkosten', 'Sonstige Betriebskosten']), BENCHMARKS);
    expect(results).toHaveLength(1);
    expect(results[0].status).toBe('warning');
    expect(results[0].details).toContain('Mietvertrag');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/engine/__tests__/sonstigeCheck.test.ts
```

- [ ] **Step 3: Write implementation**

Create `src/engine/rules/sonstigeCheck.ts`:

```ts
import type { UserInput, CheckResult, BenchmarkEntry } from '../types';
import { de } from '../../i18n/de';

export function sonstigeCheck(input: UserInput, _benchmarks: BenchmarkEntry[]): CheckResult[] {
  const hasSonstige = input.positions.some(p => p.category === 'Sonstige Betriebskosten');
  if (!hasSonstige) return [];

  return [{
    category: 'Sonstige Betriebskosten',
    status: 'warning',
    message: de.rules.sonstigeWarning,
    details: de.rules.sonstigeWarningDetails,
    legalRef: 'BetrKV \u00A72 Nr. 17',
  }];
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run src/engine/__tests__/sonstigeCheck.test.ts
```

Expected: Both tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/rules/sonstigeCheck.ts src/engine/__tests__/sonstigeCheck.test.ts
git commit -m "feat: add sonstigeCheck rule with tests"
```

---

### Task 10: Create rule registry and runChecks orchestrator

**Files:**
- Create: `src/engine/rules/index.ts`
- Create: `src/engine/runChecks.ts`
- Create: `src/engine/__tests__/runChecks.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/engine/__tests__/runChecks.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { runChecks } from '../runChecks';
import type { UserInput } from '../types';

describe('runChecks', () => {
  it('runs all rules and returns combined results', () => {
    const input: UserInput = {
      positions: [
        { id: '1', category: 'Heizkosten', amount: 80 },
        { id: '2', category: 'Wasser/Abwasser', amount: 30 },
      ],
      apartmentSizeSqm: 80,
      persons: 2,
      billingPeriodStart: '01.01.2024',
      billingPeriodEnd: '31.12.2024',
      billingPeriodMonths: 12,
    };

    const results = runChecks(input);
    // Should have: perSqm results (2), total (1), missing Grundsteuer (1)
    expect(results.length).toBeGreaterThanOrEqual(4);
  });

  it('includes billing period warning for >12 months', () => {
    const input: UserInput = {
      positions: [{ id: '1', category: 'Heizkosten', amount: 100 }],
      apartmentSizeSqm: 80,
      persons: 2,
      billingPeriodStart: '01.01.2024',
      billingPeriodEnd: '31.12.2024',
      billingPeriodMonths: 14,
    };

    const results = runChecks(input);
    const billing = results.find(r => r.category === '_billingPeriod');
    expect(billing).toBeDefined();
    expect(billing!.status).toBe('warning');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/engine/__tests__/runChecks.test.ts
```

- [ ] **Step 3: Create rule index**

Create `src/engine/rules/index.ts`:

```ts
import type { Rule } from '../types';
import { perSqmCheck } from './perSqmCheck';
import { totalCheck } from './totalCheck';
import { billingPeriodCheck } from './billingPeriod';
import { nonAllocatableCheck } from './nonAllocatable';
import { missingCategoriesCheck } from './missingCategories';
import { sonstigeCheck } from './sonstigeCheck';

export const ALL_RULES: Rule[] = [
  perSqmCheck,
  totalCheck,
  billingPeriodCheck,
  nonAllocatableCheck,
  missingCategoriesCheck,
  sonstigeCheck,
];
```

- [ ] **Step 4: Create runChecks orchestrator**

Create `src/engine/runChecks.ts`:

```ts
import type { UserInput, CheckResult } from './types';
import { BENCHMARKS } from './benchmarks';
import { ALL_RULES } from './rules';

export function runChecks(input: UserInput): CheckResult[] {
  return ALL_RULES.flatMap(rule => rule(input, BENCHMARKS));
}
```

- [ ] **Step 5: Run all tests**

```bash
npx vitest run
```

Expected: All tests across all rule files PASS.

- [ ] **Step 6: Commit**

```bash
git add src/engine/rules/index.ts src/engine/runChecks.ts src/engine/__tests__/runChecks.test.ts
git commit -m "feat: add rule registry and runChecks orchestrator"
```

---

## Chunk 3: Form Validation + UI Components (Tasks 11-15)

### Task 11: Create form validation utility

**Files:**
- Create: `src/engine/validate.ts`
- Create: `src/engine/__tests__/validate.test.ts`

- [ ] **Step 1: Write the failing test**

Create `src/engine/__tests__/validate.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { validateInput, calculateMonths } from '../validate';
import type { UserInput } from '../types';

const validInput: UserInput = {
  positions: [{ id: '1', category: 'Heizkosten', amount: 100 }],
  apartmentSizeSqm: 80,
  persons: 2,
  billingPeriodStart: '01.01.2024',
  billingPeriodEnd: '31.12.2024',
  billingPeriodMonths: 12,
};

describe('calculateMonths', () => {
  it('returns 12 for Jan 1 to Dec 31 of same year', () => {
    expect(calculateMonths('01.01.2024', '31.12.2024')).toBe(12);
  });

  it('returns 6 for Jan 1 to Jun 30', () => {
    expect(calculateMonths('01.01.2024', '30.06.2024')).toBe(6);
  });

  it('returns 1 for same month', () => {
    expect(calculateMonths('01.03.2024', '31.03.2024')).toBe(1);
  });

  it('returns 14 for a 14-month period across years', () => {
    expect(calculateMonths('01.01.2024', '28.02.2025')).toBe(14);
  });

  it('returns 0 for invalid dates', () => {
    expect(calculateMonths('invalid', '31.12.2024')).toBe(0);
  });
});

describe('validateInput', () => {
  it('returns no errors for valid input', () => {
    expect(validateInput(validInput)).toHaveLength(0);
  });

  it('returns error for zero sqm', () => {
    const errors = validateInput({ ...validInput, apartmentSizeSqm: 0 });
    expect(errors.some(e => e.field === 'apartmentSizeSqm')).toBe(true);
  });

  it('returns error for sqm over 1000', () => {
    const errors = validateInput({ ...validInput, apartmentSizeSqm: 1001 });
    expect(errors.some(e => e.field === 'apartmentSizeSqm')).toBe(true);
  });

  it('returns error for zero persons', () => {
    const errors = validateInput({ ...validInput, persons: 0 });
    expect(errors.some(e => e.field === 'persons')).toBe(true);
  });

  it('returns error for empty positions', () => {
    const errors = validateInput({ ...validInput, positions: [] });
    expect(errors.some(e => e.field === 'positions')).toBe(true);
  });

  it('returns error for negative amount', () => {
    const errors = validateInput({
      ...validInput,
      positions: [{ id: '1', category: 'Heizkosten', amount: -5 }],
    });
    expect(errors.some(e => e.field === 'position.1.amount')).toBe(true);
  });

  it('returns error when end date is before start date', () => {
    const errors = validateInput({
      ...validInput,
      billingPeriodStart: '01.06.2024',
      billingPeriodEnd: '01.01.2024',
    });
    expect(errors.some(e => e.field === 'billingPeriodEnd')).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run src/engine/__tests__/validate.test.ts
```

- [ ] **Step 3: Write implementation**

Create `src/engine/validate.ts`:

```ts
import type { UserInput, ValidationError } from './types';
import { de } from '../i18n/de';

function parseDate(ddmmyyyy: string): Date | null {
  const parts = ddmmyyyy.split('.');
  if (parts.length !== 3) return null;
  const [day, month, year] = parts.map(Number);
  if (!day || !month || !year) return null;
  const d = new Date(year, month - 1, day);
  if (d.getDate() !== day || d.getMonth() !== month - 1) return null;
  return d;
}

export function calculateMonths(start: string, end: string): number {
  const s = parseDate(start);
  const e = parseDate(end);
  if (!s || !e || e <= s) return 0;
  // Count inclusive months: Jan to Dec = 12 months
  const yearDiff = e.getFullYear() - s.getFullYear();
  const monthDiff = e.getMonth() - s.getMonth();
  return yearDiff * 12 + monthDiff + (e.getDate() >= s.getDate() ? 1 : 0);
}

export function validateInput(input: UserInput): ValidationError[] {
  const errors: ValidationError[] = [];

  if (input.apartmentSizeSqm <= 0 || input.apartmentSizeSqm > 1000) {
    errors.push({ field: 'apartmentSizeSqm', message: de.validation.sizeSqmRequired });
  }

  if (input.persons < 1 || input.persons > 20) {
    errors.push({ field: 'persons', message: de.validation.personsRequired });
  }

  const startDate = parseDate(input.billingPeriodStart);
  const endDate = parseDate(input.billingPeriodEnd);

  if (!startDate) {
    errors.push({ field: 'billingPeriodStart', message: de.validation.billingStartRequired });
  }

  if (!endDate || (startDate && endDate <= startDate)) {
    errors.push({ field: 'billingPeriodEnd', message: de.validation.billingEndRequired });
  }

  if (input.positions.length === 0) {
    errors.push({ field: 'positions', message: de.validation.positionsRequired });
  }

  input.positions.forEach((pos) => {
    if (pos.amount <= 0 || pos.amount > 100000) {
      errors.push({ field: `position.${pos.id}.amount`, message: de.validation.amountRequired });
    }
    if (pos.category === '_custom' && !pos.customLabel?.trim()) {
      errors.push({ field: `position.${pos.id}.customLabel`, message: de.validation.customLabelRequired });
    }
  });

  return errors;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run src/engine/__tests__/validate.test.ts
```

Expected: All 7 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add src/engine/validate.ts src/engine/__tests__/validate.test.ts
git commit -m "feat: add form validation with tests"
```

---

### Task 12: Build Layout component

**Files:**
- Create: `src/components/Layout.tsx`

- [ ] **Step 1: Create Layout component**

Create `src/components/Layout.tsx`:

```tsx
import { de } from '../i18n/de';

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <header className="bg-white border-b border-gray-200 py-4 px-6">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900">{de.app.title}</h1>
          <p className="text-sm text-gray-500">{de.app.subtitle}</p>
        </div>
      </header>

      <main className="flex-1 py-8 px-6">
        <div className="max-w-3xl mx-auto">
          {children}
        </div>
      </main>

      <footer className="bg-white border-t border-gray-200 py-4 px-6">
        <div className="max-w-3xl mx-auto text-xs text-gray-400 text-center">
          {de.app.disclaimer}
        </div>
      </footer>
    </div>
  );
}
```

- [ ] **Step 2: Wire into App**

Update `src/App.tsx`:

```tsx
import { Layout } from './components/Layout';
import { de } from './i18n/de';

function App() {
  return (
    <Layout>
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">{de.app.heroText}</h2>
        <button className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors">
          {de.app.ctaButton}
        </button>
      </div>
    </Layout>
  );
}

export default App;
```

- [ ] **Step 3: Verify in browser**

```bash
npm run dev
```

Expected: Page shows header, hero text, CTA button, and footer with disclaimer.

- [ ] **Step 4: Commit**

```bash
git add src/components/Layout.tsx src/App.tsx
git commit -m "feat: add Layout component with header, footer, disclaimer"
```

---

### Task 13: Build ApartmentForm component

**Files:**
- Create: `src/components/ApartmentForm.tsx`

- [ ] **Step 1: Create ApartmentForm component**

Create `src/components/ApartmentForm.tsx`:

```tsx
import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';

type Props = {
  sizeSqm: string;
  persons: string;
  billingStart: string;
  billingEnd: string;
  onSizeSqmChange: (v: string) => void;
  onPersonsChange: (v: string) => void;
  onBillingStartChange: (v: string) => void;
  onBillingEndChange: (v: string) => void;
  errors: ValidationError[];
};

function fieldError(errors: ValidationError[], field: string) {
  return errors.find(e => e.field === field)?.message;
}

export function ApartmentForm({
  sizeSqm, persons, billingStart, billingEnd,
  onSizeSqmChange, onPersonsChange, onBillingStartChange, onBillingEndChange,
  errors,
}: Props) {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">{de.form.apartmentTitle}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{de.form.sizeSqm}</label>
          <input
            type="number"
            min="1"
            max="1000"
            value={sizeSqm}
            onChange={e => onSizeSqmChange(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {fieldError(errors, 'apartmentSizeSqm') && (
            <p className="text-red-600 text-xs mt-1">{fieldError(errors, 'apartmentSizeSqm')}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{de.form.persons}</label>
          <input
            type="number"
            min="1"
            max="20"
            value={persons}
            onChange={e => onPersonsChange(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {fieldError(errors, 'persons') && (
            <p className="text-red-600 text-xs mt-1">{fieldError(errors, 'persons')}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{de.form.billingStart}</label>
          <input
            type="date"
            value={billingStart}
            onChange={e => onBillingStartChange(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {fieldError(errors, 'billingPeriodStart') && (
            <p className="text-red-600 text-xs mt-1">{fieldError(errors, 'billingPeriodStart')}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{de.form.billingEnd}</label>
          <input
            type="date"
            value={billingEnd}
            onChange={e => onBillingEndChange(e.target.value)}
            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
          {fieldError(errors, 'billingPeriodEnd') && (
            <p className="text-red-600 text-xs mt-1">{fieldError(errors, 'billingPeriodEnd')}</p>
          )}
        </div>
      </div>
    </div>
  );
}
```

Note: We use `type="date"` native HTML input for dates, then convert the `YYYY-MM-DD` value to `DD.MM.YYYY` format when building the `UserInput` object in App.tsx.

- [ ] **Step 2: Commit**

```bash
git add src/components/ApartmentForm.tsx
git commit -m "feat: add ApartmentForm component"
```

---

### Task 14: Build CostForm component

**Files:**
- Create: `src/components/CostForm.tsx`

- [ ] **Step 1: Create CostForm component**

Create `src/components/CostForm.tsx`:

```tsx
import { BENCHMARKS } from '../engine/benchmarks';
import { de } from '../i18n/de';
import type { ValidationError } from '../engine/types';

export type FormPosition = {
  id: string;
  category: string;
  customLabel: string;
  amount: string;
  enabled: boolean;
};

type Props = {
  positions: FormPosition[];
  onToggle: (id: string) => void;
  onAmountChange: (id: string, amount: string) => void;
  onCustomLabelChange: (id: string, label: string) => void;
  onAddCustom: () => void;
  onRemoveCustom: (id: string) => void;
  errors: ValidationError[];
};

function fieldError(errors: ValidationError[], field: string) {
  return errors.find(e => e.field === field)?.message;
}

export function CostForm({
  positions, onToggle, onAmountChange, onCustomLabelChange, onAddCustom, onRemoveCustom, errors,
}: Props) {
  const standardPositions = positions.filter(p => p.category !== '_custom');
  const customPositions = positions.filter(p => p.category === '_custom');

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">{de.form.positionsTitle}</h3>

      {fieldError(errors, 'positions') && (
        <p className="text-red-600 text-sm mb-4">{fieldError(errors, 'positions')}</p>
      )}

      <div className="space-y-3">
        {standardPositions.map((pos) => {
          const benchmark = BENCHMARKS.find(b => b.category === pos.category);
          return (
            <div key={pos.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <input
                  type="checkbox"
                  checked={pos.enabled}
                  onChange={() => onToggle(pos.id)}
                  id={`pos-${pos.id}`}
                  className="h-4 w-4 text-blue-600 rounded border-gray-300"
                />
                <label htmlFor={`pos-${pos.id}`} className={`text-sm ${pos.enabled ? 'text-gray-800' : 'text-gray-400'}`}>
                  {pos.category}
                  {benchmark?.legalRef && (
                    <span className="text-xs text-gray-400 ml-1">({benchmark.legalRef})</span>
                  )}
                </label>
              </div>
              {pos.enabled && (
                <div className="flex-shrink-0 ml-7 sm:ml-0">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder={de.form.amount}
                    value={pos.amount}
                    onChange={e => onAmountChange(pos.id, e.target.value)}
                    aria-label={`${pos.category} ${de.form.amount}`}
                    className="w-32 border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                  {fieldError(errors, `position.${pos.id}.amount`) && (
                    <p className="text-red-600 text-xs mt-1">{fieldError(errors, `position.${pos.id}.amount`)}</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {customPositions.length > 0 && (
        <div className="mt-6 pt-4 border-t border-gray-100 space-y-3">
          {customPositions.map((pos) => (
            <div key={pos.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
              <input
                type="text"
                placeholder={de.form.customLabel}
                value={pos.customLabel}
                onChange={e => onCustomLabelChange(pos.id, e.target.value)}
                aria-label={de.form.customLabel}
                className="flex-1 border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder={de.form.amount}
                value={pos.amount}
                onChange={e => onAmountChange(pos.id, e.target.value)}
                aria-label={`${pos.customLabel || 'Andere Position'} ${de.form.amount}`}
                className="w-32 border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => onRemoveCustom(pos.id)}
                className="text-red-400 hover:text-red-600 text-sm px-2"
                aria-label="Entfernen"
              >
                X
              </button>
              {fieldError(errors, `position.${pos.id}.amount`) && (
                <p className="text-red-600 text-xs">{fieldError(errors, `position.${pos.id}.amount`)}</p>
              )}
              {fieldError(errors, `position.${pos.id}.customLabel`) && (
                <p className="text-red-600 text-xs">{fieldError(errors, `position.${pos.id}.customLabel`)}</p>
              )}
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={onAddCustom}
        className="mt-4 text-sm text-blue-600 hover:text-blue-800 font-medium"
      >
        + {de.form.addCustomPosition}
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/components/CostForm.tsx
git commit -m "feat: add CostForm component with checklist and custom rows"
```

---

### Task 15: Build ResultsDashboard and ResultCard components

**Files:**
- Create: `src/components/ResultCard.tsx`
- Create: `src/components/ResultsDashboard.tsx`

- [ ] **Step 1: Create ResultCard component**

Create `src/components/ResultCard.tsx`:

```tsx
import type { CheckResult } from '../engine/types';
import { de } from '../i18n/de';

const STATUS_STYLES = {
  ok: { bg: 'bg-green-50', border: 'border-green-200', dot: 'bg-green-500', label: de.results.statusOk },
  warning: { bg: 'bg-yellow-50', border: 'border-yellow-200', dot: 'bg-yellow-500', label: de.results.statusWarning },
  alert: { bg: 'bg-red-50', border: 'border-red-200', dot: 'bg-red-500', label: de.results.statusAlert },
};

export function ResultCard({ result }: { result: CheckResult }) {
  const style = STATUS_STYLES[result.status];

  return (
    <div className={`rounded-lg border ${style.border} ${style.bg} p-4`}>
      <div className="flex items-start gap-3">
        <span className={`mt-1 h-3 w-3 rounded-full flex-shrink-0 ${style.dot}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-semibold text-gray-800">{result.category === '_total' ? de.results.totalSummary : result.category}</h4>
            <span className="text-xs text-gray-500">{style.label}</span>
          </div>
          <p className="text-sm text-gray-700 mt-1">{result.message}</p>
          {result.details && (
            <p className="text-xs text-gray-500 mt-1">{result.details}</p>
          )}
          {result.actualPerSqm !== undefined && result.benchmarkPerSqm !== undefined && (
            <div className="flex gap-4 mt-2 text-xs text-gray-500">
              <span>{de.results.yourValue}: {result.actualPerSqm.toFixed(2)} {de.results.perSqmLabel}</span>
              <span>{de.results.nationalAverage}: {result.benchmarkPerSqm.toFixed(2)} {de.results.perSqmLabel}</span>
            </div>
          )}
          {result.legalRef && (
            <p className="text-xs text-gray-400 mt-1">{result.legalRef}</p>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create ResultsDashboard component**

Create `src/components/ResultsDashboard.tsx`:

```tsx
import type { CheckResult } from '../engine/types';
import { ResultCard } from './ResultCard';
import { de } from '../i18n/de';

type Props = {
  results: CheckResult[];
  billingPeriodMonths: number;
  onReset: () => void;
};

export function ResultsDashboard({ results, billingPeriodMonths, onReset }: Props) {
  const totalResult = results.find(r => r.category === '_total');
  const positionResults = results.filter(r => r.category !== '_total' && r.category !== '_billingPeriod');
  const formalResults = results.filter(r => r.category === '_billingPeriod');

  const alerts = results.filter(r => r.status === 'alert').length;
  const warnings = results.filter(r => r.status === 'warning').length;

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-900 mb-4">{de.results.title}</h2>

      {billingPeriodMonths < 12 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-sm text-blue-800">
          {de.results.annualizedNote.replace('{months}', String(billingPeriodMonths))}
        </div>
      )}

      <div className="flex gap-4 mb-6 text-sm">
        {alerts > 0 && <span className="text-red-600 font-medium">{de.results.alertCount.replace('{count}', String(alerts))}</span>}
        {warnings > 0 && <span className="text-yellow-600 font-medium">{de.results.warningCount.replace('{count}', String(warnings))}</span>}
        {alerts === 0 && warnings === 0 && <span className="text-green-600 font-medium">{de.results.noIssues}</span>}
      </div>

      {totalResult && (
        <div className="mb-6">
          <ResultCard result={totalResult} />
        </div>
      )}

      {formalResults.length > 0 && (
        <div className="space-y-3 mb-6">
          {formalResults.map((r, i) => <ResultCard key={i} result={r} />)}
        </div>
      )}

      {positionResults.length > 0 && (
        <div className="space-y-3 mb-6">
          {positionResults.map((r, i) => <ResultCard key={i} result={r} />)}
        </div>
      )}

      <div className="flex gap-4 mt-8">
        <button
          onClick={onReset}
          className="bg-gray-100 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
        >
          {de.form.resetButton}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/ResultCard.tsx src/components/ResultsDashboard.tsx
git commit -m "feat: add ResultsDashboard and ResultCard components"
```

---

## Chunk 4: Wire App Together (Task 16)

### Task 16: Wire form, validation, engine, and results in App.tsx

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Implement full App with state management**

Replace `src/App.tsx` with:

```tsx
import { useState, useCallback } from 'react';
import { Layout } from './components/Layout';
import { ApartmentForm } from './components/ApartmentForm';
import { CostForm, type FormPosition } from './components/CostForm';
import { ResultsDashboard } from './components/ResultsDashboard';
import { runChecks } from './engine/runChecks';
import { validateInput, calculateMonths } from './engine/validate';
import { BENCHMARKS } from './engine/benchmarks';
import { de } from './i18n/de';
import type { UserInput, CheckResult, ValidationError } from './engine/types';

type View = 'landing' | 'form' | 'results';

function buildInitialPositions(): FormPosition[] {
  return BENCHMARKS.map(b => ({
    id: b.id,
    category: b.category,
    customLabel: '',
    amount: '',
    enabled: false,
  }));
}

function formatDateToDDMMYYYY(isoDate: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

let customCounter = 0;

function App() {
  const [view, setView] = useState<View>('landing');
  const [sizeSqm, setSizeSqm] = useState('');
  const [persons, setPersons] = useState('2');
  const [billingStart, setBillingStart] = useState('');
  const [billingEnd, setBillingEnd] = useState('');
  const [positions, setPositions] = useState<FormPosition[]>(buildInitialPositions);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [results, setResults] = useState<CheckResult[]>([]);
  const [billingMonths, setBillingMonths] = useState(12);

  const handleToggle = useCallback((id: string) => {
    setPositions(prev => prev.map(p => p.id === id ? { ...p, enabled: !p.enabled } : p));
  }, []);

  const handleAmountChange = useCallback((id: string, amount: string) => {
    setPositions(prev => prev.map(p => p.id === id ? { ...p, amount } : p));
  }, []);

  const handleCustomLabelChange = useCallback((id: string, label: string) => {
    setPositions(prev => prev.map(p => p.id === id ? { ...p, customLabel: label } : p));
  }, []);

  const handleAddCustom = useCallback(() => {
    customCounter++;
    setPositions(prev => [...prev, {
      id: `custom_${customCounter}`,
      category: '_custom',
      customLabel: '',
      amount: '',
      enabled: true,
    }]);
  }, []);

  const handleRemoveCustom = useCallback((id: string) => {
    setPositions(prev => prev.filter(p => p.id !== id));
  }, []);

  const handleSubmit = () => {
    const startFormatted = formatDateToDDMMYYYY(billingStart);
    const endFormatted = formatDateToDDMMYYYY(billingEnd);
    const months = calculateMonths(startFormatted, endFormatted);

    const enabledPositions = positions.filter(p => p.enabled || p.category === '_custom');

    const input: UserInput = {
      positions: enabledPositions.map(p => ({
        id: p.id,
        category: p.category,
        customLabel: p.customLabel || undefined,
        amount: parseFloat(p.amount) || 0,
      })),
      apartmentSizeSqm: parseFloat(sizeSqm) || 0,
      persons: parseInt(persons) || 0,
      billingPeriodStart: startFormatted,
      billingPeriodEnd: endFormatted,
      billingPeriodMonths: months,
    };

    const validationErrors = validateInput(input);
    setErrors(validationErrors);

    if (validationErrors.length > 0) return;

    const checkResults = runChecks(input);
    setResults(checkResults);
    setBillingMonths(months);
    setView('results');
  };

  const handleReset = () => {
    setView('form');
    setSizeSqm('');
    setPersons('2');
    setBillingStart('');
    setBillingEnd('');
    setPositions(buildInitialPositions());
    setErrors([]);
    setResults([]);
  };

  return (
    <Layout>
      {view === 'landing' && (
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">{de.app.heroText}</h2>
          <button
            onClick={() => setView('form')}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            {de.app.ctaButton}
          </button>
        </div>
      )}

      {view === 'form' && (
        <div>
          <ApartmentForm
            sizeSqm={sizeSqm}
            persons={persons}
            billingStart={billingStart}
            billingEnd={billingEnd}
            onSizeSqmChange={setSizeSqm}
            onPersonsChange={setPersons}
            onBillingStartChange={setBillingStart}
            onBillingEndChange={setBillingEnd}
            errors={errors}
          />
          <CostForm
            positions={positions}
            onToggle={handleToggle}
            onAmountChange={handleAmountChange}
            onCustomLabelChange={handleCustomLabelChange}
            onAddCustom={handleAddCustom}
            onRemoveCustom={handleRemoveCustom}
            errors={errors}
          />
          <button
            onClick={handleSubmit}
            className="w-full bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            {de.form.submitButton}
          </button>
        </div>
      )}

      {view === 'results' && (
        <ResultsDashboard
          results={results}
          billingPeriodMonths={billingMonths}
          onReset={handleReset}
        />
      )}
    </Layout>
  );
}

export default App;
```

- [ ] **Step 2: Run all tests**

```bash
npx vitest run
```

Expected: All tests PASS.

- [ ] **Step 3: Verify in browser**

```bash
npm run dev
```

Expected: Full flow works — landing -> form (checklist, apartment data) -> submit -> results with traffic lights.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "feat: wire complete form -> validation -> check engine -> results flow"
```

---

## Chunk 5: Day 2 Features — PDF Upload + PDF Export (Tasks 17-19)

### Task 17: Add PDF text extraction (lazy-loaded)

**Files:**
- Create: `src/pdf/extractPositions.ts`

- [ ] **Step 1: Install pdfjs-dist**

```bash
npm install pdfjs-dist
```

- [ ] **Step 2: Create extraction module**

Create `src/pdf/extractPositions.ts`:

```ts
import { BENCHMARKS } from '../engine/benchmarks';
import type { CostPosition } from '../engine/types';

type ExtractionResult = {
  positions: Partial<CostPosition>[];
  apartmentSizeSqm?: number;
  warnings: string[];
};

const CATEGORY_ALIASES: Record<string, string[]> = {
  'Heizkosten': ['heizkosten', 'heizung', 'heizungskosten', 'zentralheizung'],
  'Warmwasser': ['warmwasser', 'warmwasserversorgung'],
  'Wasser/Abwasser': ['wasser', 'abwasser', 'wasserversorgung', 'entwaesserung', 'kaltwasser', 'frischwasser'],
  'Grundsteuer': ['grundsteuer'],
  'Muellabfuhr': ['muell', 'muellabfuhr', 'muellbeseitigung', 'abfallentsorgung'],
  'Gebaeudereinigung': ['gebaeudereinigung', 'hausreinigung', 'reinigung', 'treppenhausreinigung'],
  'Gartenpflege': ['gartenpflege', 'garten', 'aussenanlagen'],
  'Aufzug': ['aufzug', 'fahrstuhl', 'aufzugskosten'],
  'Strassenreinigung': ['strassenreinigung', 'winterdienst', 'streudienst'],
  'Beleuchtung (Allgemeinflaechen)': ['beleuchtung', 'allgemeinstrom', 'hausstrom'],
  'Schornsteinfeger': ['schornsteinfeger', 'schornsteinreinigung', 'kaminkehrer'],
  'Versicherungen': ['versicherung', 'versicherungen', 'sachversicherung', 'haftpflicht', 'gebaeudeversicherung'],
  'Hausmeister': ['hausmeister', 'hauswart'],
  'Gemeinschaftsantenne/Kabel': ['kabel', 'kabelanschluss', 'antenne', 'gemeinschaftsantenne', 'sat-anlage'],
  'Sonstige Betriebskosten': ['sonstige'],
};

const AMOUNT_PATTERN = /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d{1,2}))\s*(?:EUR|€)?/gi;
const SQM_PATTERN = /(\d{1,4}(?:[.,]\d{1,2})?)\s*(?:m²|m2|qm)/gi;

function matchCategory(text: string): string | null {
  const lower = text.toLowerCase();
  for (const [category, aliases] of Object.entries(CATEGORY_ALIASES)) {
    if (aliases.some(alias => lower.includes(alias))) {
      return category;
    }
  }
  return null;
}

function parseAmount(text: string): number | null {
  const cleaned = text.replace(/\./g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

export async function extractPositionsFromPdf(file: File): Promise<ExtractionResult> {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url,
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item: { str?: string }) => item.str ?? '')
      .join(' ');
    fullText += pageText + '\n';
  }

  if (fullText.trim().length < 20) {
    return { positions: [], warnings: ['no_text'] };
  }

  const positions: Partial<CostPosition>[] = [];
  const lines = fullText.split('\n');

  for (const line of lines) {
    const category = matchCategory(line);
    if (!category) continue;

    const amounts: number[] = [];
    let match;
    const amountRegex = new RegExp(AMOUNT_PATTERN.source, 'gi');
    while ((match = amountRegex.exec(line)) !== null) {
      const amt = parseAmount(match[1]);
      if (amt !== null && amt > 0) amounts.push(amt);
    }

    if (amounts.length > 0) {
      // Take the last amount on the line (usually the final/total)
      positions.push({
        category,
        amount: amounts[amounts.length - 1],
      });
    }
  }

  // Extract apartment size
  let apartmentSizeSqm: number | undefined;
  const sqmRegex = new RegExp(SQM_PATTERN.source, 'gi');
  const sqmMatch = sqmRegex.exec(fullText);
  if (sqmMatch) {
    const size = parseFloat(sqmMatch[1].replace(',', '.'));
    if (size > 0 && size <= 1000) apartmentSizeSqm = size;
  }

  const warnings: string[] = [];
  if (positions.length === 0) warnings.push('no_positions');

  return { positions, apartmentSizeSqm, warnings };
}
```

- [ ] **Step 3: Commit**

```bash
git add src/pdf/extractPositions.ts
git commit -m "feat: add client-side PDF text extraction with category matching"
```

---

### Task 18: Build PdfUpload component and wire to form

**Files:**
- Create: `src/components/PdfUpload.tsx`
- Modify: `src/App.tsx` — add PDF upload handler

- [ ] **Step 1: Create PdfUpload component**

Create `src/components/PdfUpload.tsx`:

```tsx
import { useState, useCallback } from 'react';
import { de } from '../i18n/de';

type Props = {
  onExtracted: (result: {
    positions: { category: string; amount: number }[];
    apartmentSizeSqm?: number;
  }) => void;
};

export function PdfUpload({ onExtracted }: Props) {
  const [loading, setLoading] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(async (file: File) => {
    if (!file.name.toLowerCase().endsWith('.pdf')) return;

    setLoading(true);
    setWarning(null);

    try {
      const { extractPositionsFromPdf } = await import('../pdf/extractPositions');
      const result = await extractPositionsFromPdf(file);

      if (result.warnings.includes('no_text')) {
        setWarning(de.pdf.noTextFound);
      } else if (result.warnings.includes('no_positions')) {
        setWarning(de.pdf.noPositionsFound);
      } else {
        onExtracted({
          positions: result.positions.map(p => ({
            category: p.category ?? '',
            amount: p.amount ?? 0,
          })),
          apartmentSizeSqm: result.apartmentSizeSqm,
        });
      }
    } catch {
      setWarning(de.pdf.generalError);
    } finally {
      setLoading(false);
    }
  }, [onExtracted]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }, [handleFile]);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">{de.form.pdfUpload}</h3>
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
          dragOver ? 'border-blue-400 bg-blue-50' : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        <input
          type="file"
          accept=".pdf"
          onChange={handleChange}
          className="hidden"
          id="pdf-upload"
        />
        <label htmlFor="pdf-upload" className="cursor-pointer">
          {loading ? (
            <p className="text-sm text-gray-500">PDF wird verarbeitet...</p>
          ) : (
            <p className="text-sm text-gray-500">{de.form.pdfUploadHint}</p>
          )}
        </label>
      </div>
      {warning && (
        <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
          {warning}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Add PDF handler to App.tsx**

In `src/App.tsx`, add this handler inside the `App` function (after `handleRemoveCustom`):

```tsx
const handlePdfExtracted = useCallback((result: {
  positions: { category: string; amount: number }[];
  apartmentSizeSqm?: number;
}) => {
  setPositions(prev => {
    const updated = [...prev];
    for (const extracted of result.positions) {
      const existing = updated.find(p => p.category === extracted.category);
      if (existing) {
        existing.enabled = true;
        existing.amount = String(extracted.amount);
      }
    }
    return updated;
  });
  if (result.apartmentSizeSqm) {
    setSizeSqm(String(result.apartmentSizeSqm));
  }
}, []);
```

Then add the `PdfUpload` import and component in the form view, between `ApartmentForm` and `CostForm`:

```tsx
import { PdfUpload } from './components/PdfUpload';

// In the form view JSX:
<PdfUpload onExtracted={handlePdfExtracted} />
```

- [ ] **Step 3: Verify in browser**

Test with a sample PDF.

- [ ] **Step 4: Commit**

```bash
git add src/components/PdfUpload.tsx src/App.tsx
git commit -m "feat: add PDF upload with client-side extraction"
```

---

### Task 19: Add PDF report export

**Files:**
- Create: `src/export/generateReport.ts`
- Create: `src/components/ExportButton.tsx`
- Modify: `src/components/ResultsDashboard.tsx` — add export button

- [ ] **Step 1: Install jsPDF**

```bash
npm install jspdf
```

- [ ] **Step 2: Create report generator**

Create `src/export/generateReport.ts`:

```ts
import type { CheckResult } from '../engine/types';

const STATUS_LABELS = { ok: 'OK', warning: 'Hinweis', alert: 'Auffaellig' };

export async function generateReport(results: CheckResult[], billingMonths: number) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF();

  let y = 20;

  doc.setFontSize(18);
  doc.text('NebenCheck — Ergebnis', 20, y);
  y += 12;

  doc.setFontSize(10);
  doc.setTextColor(128);
  doc.text('Unverbindliche Ersteinschaetzung, keine Rechtsberatung.', 20, y);
  doc.setTextColor(0);
  y += 10;

  if (billingMonths < 12) {
    doc.setFontSize(9);
    doc.setTextColor(0, 0, 180);
    doc.text(`Hinweis: Betraege wurden auf 12 Monate hochgerechnet (Abrechnungszeitraum: ${billingMonths} Monate).`, 20, y);
    doc.setTextColor(0);
    y += 8;
  }

  doc.setFontSize(10);
  for (const r of results) {
    if (y > 270) {
      doc.addPage();
      y = 20;
    }

    const label = r.category === '_total' ? 'Gesamt' : r.category === '_billingPeriod' ? 'Abrechnungszeitraum' : r.category;
    const status = STATUS_LABELS[r.status];

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`[${status}] ${label}`, 20, y);
    y += 6;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(r.message, 170);
    doc.text(lines, 20, y);
    y += lines.length * 5;

    if (r.details) {
      doc.setTextColor(100);
      const detailLines = doc.splitTextToSize(r.details, 170);
      doc.text(detailLines, 20, y);
      y += detailLines.length * 5;
      doc.setTextColor(0);
    }

    if (r.actualPerSqm !== undefined && r.benchmarkPerSqm !== undefined) {
      doc.text(`Ihr Wert: ${r.actualPerSqm.toFixed(2)} EUR/m\u00B2/Jahr | Durchschnitt: ${r.benchmarkPerSqm.toFixed(2)} EUR/m\u00B2/Jahr`, 20, y);
      y += 5;
    }

    y += 4;
  }

  doc.save('nebencheck-ergebnis.pdf');
}
```

- [ ] **Step 3: Create ExportButton component**

Create `src/components/ExportButton.tsx`:

```tsx
import { useState } from 'react';
import type { CheckResult } from '../engine/types';
import { de } from '../i18n/de';

type Props = {
  results: CheckResult[];
  billingPeriodMonths: number;
};

export function ExportButton({ results, billingPeriodMonths }: Props) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      const { generateReport } = await import('../export/generateReport');
      await generateReport(results, billingPeriodMonths);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="bg-blue-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
    >
      {loading ? 'PDF wird erstellt...' : de.results.exportPdf}
    </button>
  );
}
```

- [ ] **Step 4: Add ExportButton to ResultsDashboard**

In `src/components/ResultsDashboard.tsx`, import and add `ExportButton` in the button row:

```tsx
import { ExportButton } from './ExportButton';

// In the JSX, replace the button div at the bottom:
<div className="flex gap-4 mt-8">
  <ExportButton results={results} billingPeriodMonths={billingPeriodMonths} />
  <button
    onClick={onReset}
    className="bg-gray-100 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-200 transition-colors"
  >
    {de.form.resetButton}
  </button>
</div>
```

- [ ] **Step 5: Verify in browser**

Full flow: fill form -> check -> export PDF -> verify downloaded PDF.

- [ ] **Step 6: Commit**

```bash
git add src/export/generateReport.ts src/components/ExportButton.tsx src/components/ResultsDashboard.tsx
git commit -m "feat: add PDF report export with jsPDF (lazy-loaded)"
```

---

## Chunk 6: Polish + Deploy (Tasks 20-22)

### Task 20: Responsive design pass

**Files:**
- Modify: `src/components/CostForm.tsx` — improve mobile layout
- Modify: `src/components/ApartmentForm.tsx` — ensure mobile-friendly
- Modify: `src/components/ResultCard.tsx` — stack on mobile

- [ ] **Step 1: Review all components on mobile viewport**

```bash
npm run dev
```

Open browser devtools, toggle device emulation (375px wide). Review each view.

- [ ] **Step 2: Fix any layout issues**

Common fixes:
- `CostForm`: On mobile, stack checkbox+label above amount input (change flex to flex-col on small screens)
- `ResultCard`: Values should wrap naturally with `flex-wrap`
- Ensure no horizontal overflow

Update `CostForm.tsx` — change the standard position row:

```tsx
<div key={pos.id} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
```

- [ ] **Step 3: Add viewport meta tag**

Verify `index.html` has:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
```

(Vite scaffold includes this by default.)

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "fix: improve responsive layout for mobile devices"
```

---

### Task 21: Add favicon and meta tags

**Files:**
- Create: `public/favicon.svg`
- Modify: `index.html`

- [ ] **Step 1: Create a simple SVG favicon**

Create `public/favicon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="6" fill="#2563eb"/>
  <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" fill="white" font-size="18" font-family="system-ui">N</text>
</svg>
```

- [ ] **Step 2: Update index.html meta tags**

Update `index.html` `<head>` to include:

```html
<meta name="description" content="Pruefen Sie Ihre Nebenkostenabrechnung kostenlos und anonym. Alle Daten bleiben in Ihrem Browser." />
<meta property="og:title" content="NebenCheck" />
<meta property="og:description" content="Nebenkostenabrechnung kostenlos pruefen" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
```

- [ ] **Step 3: Commit**

```bash
git add public/favicon.svg index.html
git commit -m "feat: add favicon and meta tags"
```

---

### Task 22: Final build check and deploy

**Files:**
- No new files

- [ ] **Step 1: Run all tests**

```bash
npx vitest run
```

Expected: All tests PASS.

- [ ] **Step 2: Run production build**

```bash
npm run build
```

Expected: Build succeeds, output in `dist/`.

- [ ] **Step 3: Preview production build**

```bash
npm run preview
```

Expected: App works at localhost:4173. Test full flow.

- [ ] **Step 4: Verify bundle size**

```bash
ls -lh dist/assets/*.js
```

Expected: Main bundle < 200KB. PDF-related chunks are separate.

- [ ] **Step 5: Deploy to Vercel**

```bash
npx vercel --prod
```

Or connect the repo to Vercel for automatic deploys.

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "chore: production build verified, ready for deployment"
```
