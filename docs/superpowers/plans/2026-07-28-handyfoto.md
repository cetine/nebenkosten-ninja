# Handyfoto — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine mit dem Handy abfotografierte Nebenkostenabrechnung führt zu einem vorbefüllten Prüfbogen — ebenso ein gescanntes PDF ohne Textebene, dessen On-Device-OCR nichts Brauchbares liefert.

**Architecture:** Der Canvas-Render existiert bereits in `src/pdf/ocrPdf.ts:60-115` und wird zu einer wiederverwendbaren Funktion herausgelöst. Fotos gehen denselben Weg wie gerenderte PDF-Seiten: als JPEG-Bitmaps mit Größenbudget an einen neuen Endpunkt `api/vision-extract.ts`, der die geteilte KI-Schicht nutzt. Dafür bekommt `api/_lib/ai.ts` erstmals Bildinhalte — eine Änderung an `ToolCall` und **beiden** Transporten. Weil ein kostenloser Endpunkt damit ein teures Vision-Modell aufruft, ist Rate Limiting Teil dieses Plans, nicht ein Nachtrag.

**Tech Stack:** TypeScript, React 19, pdfjs-dist, Vitest, Anthropic Messages API (Vision), Supabase (bestehende Abhängigkeit, hier als Zähler-Speicher).

## Global Constraints

- Kein Production-Deploy in diesem Plan. Verifikation über `npm test`, `npm run build`, `npm run dev`.
- **Dieser Plan darf nicht vor dem Plan „Absender-Identität" live gehen.** Er verändert, was das Gerät verlässt; die Datenschutzerklärung dort muss vorher stimmen.
- Keine neue Vendor-Abhängigkeit. Der Zähler für das Rate Limiting läuft über die bereits genutzte Supabase-Instanz (EU-Region, bestehender AVV) — kein Upstash, kein Redis, kein neuer Vertrag.
- Kein HEIC-Konverter als Abhängigkeit (`heic2any`/`libheif-js` wiegen über ein Megabyte WASM). Stattdessen Dekodierversuch mit Bordmitteln plus klare Fehlermeldung.
- Bildbudget: höchstens 6 Seiten, zusammen höchstens **3,5 MB** nach Base64. Konservativ gewählt, damit die Grenze unabhängig von der Vercel-Plankonfiguration hält.
- `MAX_STATEMENT_CHARS` (60 000) gilt weiterhin für Text und ist für Bilder bedeutungslos — Bilder bekommen ein eigenes Byte-Budget.
- Rate Limiting fällt für KI-Endpunkte **geschlossen** aus (Speicher nicht erreichbar → 503), für `/api/track` **offen** (Telemetrie darf den Dienst nie blockieren).
- Bindende Terminologie unverändert.

---

## File Structure

| Datei | Verantwortung |
|---|---|
| `src/pdf/renderPages.ts` (neu) | `renderPdfPagesToImages()` — der aus `ocrPdf.ts` gelöste Render-Teil, mit Größenbudget. |
| `src/pdf/__tests__/imageBudget.test.ts` (neu) | Budgetlogik: Seitenzahl, Qualitätsstufen, Abbruch. |
| `src/pdf/ocrPdf.ts` (ändern) | Nutzt `renderPdfPagesToImages()`, statt selbst zu rendern. |
| `src/upload/acceptedFiles.ts` (neu) | MIME-Allowlist und Klassifikation `pdf` / `image` / `unsupported`. |
| `src/upload/__tests__/acceptedFiles.test.ts` (neu) | Allowlist, HEIC-Sonderfall, Ablehnung. |
| `src/components/PdfUpload.tsx` (ändern) | Nimmt Bilder an, zeigt Ablehnungen sichtbar, ruft die Vision-Extraktion. |
| `api/_lib/ai.ts` (ändern) | `ToolCall` bekommt optionale Bildblöcke; beide Transporte senden sie. |
| `api/_lib/rateLimit.ts` (neu) | `enforceRateLimit()` gegen Supabase, fixes Fenster. |
| `api/_lib/__tests__/rateLimit.test.ts` (neu) | Zählung, Ablauf, Ausfallverhalten, IP-Ermittlung. |
| `supabase/migrations/*_rate_limits.sql` (neu) | Tabelle + atomare Zählfunktion. |
| `api/vision-extract.ts` (neu) | Der Bild-Endpunkt. |
| `api/ocr-extract.ts` (ändern) | Rate Limit, korrigiertes Zeichenlimit. |
| `api/checkout.ts`, `api/verify.ts`, `api/track.ts` (ändern) | Rate Limit. |
| `vercel.json` (ändern) | `maxDuration` für `vision-extract.ts` und `ocr-extract.ts`. |
| `src/i18n/de.ts`, `index.html`, `docs/seo/template.html` (ändern) | Datenschutzaussage präzisieren, neue Meldungen. |

---

### Task 1: MIME-Allowlist

**Files:**
- Create: `src/upload/acceptedFiles.ts`
- Create: `src/upload/__tests__/acceptedFiles.test.ts`

**Interfaces:**
- Consumes: nichts.
- Produces:
  ```ts
  export type FileKind = 'pdf' | 'image' | 'unsupported';
  export const ACCEPT_ATTRIBUTE: string;
  export function classifyFile(file: Pick<File, 'name' | 'type'>): FileKind;
  export function isProbablyHeic(file: Pick<File, 'name' | 'type'>): boolean;
  ```

**Hintergrund:** `PdfUpload.tsx:30` verwirft heute alles, was nicht `application/pdf` ist — **stumm**, für Dateiauswahl und Drag-and-Drop gleichermaßen. `image/*` als Ersatz wäre falsch: Über die iOS-Dateien-App kommt HEIC, das weder Canvas noch die Vision-API akzeptiert. Deshalb eine explizite Liste plus HEIC-Erkennung für eine brauchbare Fehlermeldung.

- [ ] **Step 1: Write the failing test**

`src/upload/__tests__/acceptedFiles.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { ACCEPT_ATTRIBUTE, classifyFile, isProbablyHeic } from '../acceptedFiles';

const f = (name: string, type: string) => ({ name, type });

describe('classifyFile', () => {
  it('erkennt PDFs', () => {
    expect(classifyFile(f('abrechnung.pdf', 'application/pdf'))).toBe('pdf');
  });

  it('erkennt die unterstützten Bildformate', () => {
    expect(classifyFile(f('foto.jpg', 'image/jpeg'))).toBe('image');
    expect(classifyFile(f('foto.png', 'image/png'))).toBe('image');
    expect(classifyFile(f('foto.webp', 'image/webp'))).toBe('image');
  });

  it('behandelt HEIC als Bild, damit die Meldung konkret werden kann', () => {
    expect(classifyFile(f('IMG_0001.HEIC', 'image/heic'))).toBe('image');
    expect(classifyFile(f('IMG_0001.heic', ''))).toBe('image');
  });

  it('lehnt alles andere ab', () => {
    expect(classifyFile(f('abrechnung.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'))).toBe('unsupported');
    expect(classifyFile(f('archiv.zip', 'application/zip'))).toBe('unsupported');
    expect(classifyFile(f('film.mp4', 'video/mp4'))).toBe('unsupported');
  });

  it('fällt auf die Dateiendung zurück, wenn der Browser keinen Typ liefert', () => {
    expect(classifyFile(f('abrechnung.pdf', ''))).toBe('pdf');
    expect(classifyFile(f('foto.jpeg', ''))).toBe('image');
    expect(classifyFile(f('ohneendung', ''))).toBe('unsupported');
  });
});

describe('isProbablyHeic', () => {
  it('erkennt HEIC an Typ und Endung', () => {
    expect(isProbablyHeic(f('IMG.heic', 'image/heic'))).toBe(true);
    expect(isProbablyHeic(f('IMG.HEIF', ''))).toBe(true);
    expect(isProbablyHeic(f('foto.jpg', 'image/jpeg'))).toBe(false);
  });
});

describe('ACCEPT_ATTRIBUTE', () => {
  it('nennt PDF und die Bildtypen einzeln statt image/*', () => {
    expect(ACCEPT_ATTRIBUTE).toContain('application/pdf');
    expect(ACCEPT_ATTRIBUTE).toContain('image/jpeg');
    expect(ACCEPT_ATTRIBUTE).not.toContain('image/*');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/upload/__tests__/acceptedFiles.test.ts`
Expected: FAIL — `Failed to resolve import "../acceptedFiles"`.

- [ ] **Step 3: Modul schreiben**

`src/upload/acceptedFiles.ts`:

```ts
/**
 * Welche Dateien der Prüfbogen annimmt.
 *
 * Bewusst eine Allowlist statt image/*: Über die iOS-Dateien-App kommt HEIC,
 * das Canvas in Chrome nicht dekodiert und die Vision-API nicht akzeptiert.
 * HEIC wird deshalb als Bild klassifiziert — die Ablehnung passiert erst beim
 * Dekodieren, mit einer Meldung, die der Nutzerin weiterhilft.
 */

export type FileKind = 'pdf' | 'image' | 'unsupported';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.heif'];
const HEIC_EXTENSIONS = ['.heic', '.heif'];

/** Wert für das accept-Attribut des Datei-Inputs. */
export const ACCEPT_ATTRIBUTE = ['application/pdf', ...IMAGE_TYPES].join(',');

const extensionOf = (name: string) => {
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot).toLowerCase();
};

export function classifyFile(file: Pick<File, 'name' | 'type'>): FileKind {
  const type = file.type.toLowerCase();
  const extension = extensionOf(file.name);

  if (type === 'application/pdf' || extension === '.pdf') return 'pdf';
  if (IMAGE_TYPES.includes(type) || IMAGE_EXTENSIONS.includes(extension)) return 'image';
  return 'unsupported';
}

export function isProbablyHeic(file: Pick<File, 'name' | 'type'>): boolean {
  const type = file.type.toLowerCase();
  return type === 'image/heic' || type === 'image/heif' || HEIC_EXTENSIONS.includes(extensionOf(file.name));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/upload/__tests__/acceptedFiles.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/upload/acceptedFiles.ts src/upload/__tests__/acceptedFiles.test.ts
git commit -m "feat(upload): mime-allowlist für pdf und fotos"
```

---

### Task 2: Bildbudget und Render-Extraktion

**Files:**
- Create: `src/pdf/renderPages.ts`
- Create: `src/pdf/__tests__/imageBudget.test.ts`
- Modify: `src/pdf/ocrPdf.ts:60-115`

**Interfaces:**
- Consumes: `pdfjs-dist` (bereits vorhanden).
- Produces:
  ```ts
  export type PageImage = { dataUrl: string; bytes: number };
  export const MAX_IMAGE_PAGES = 6;
  export const MAX_TOTAL_IMAGE_BYTES = 3_500_000;
  export const JPEG_QUALITY_STEPS: readonly number[]; // [0.82, 0.7, 0.6]
  export function fitsBudget(images: PageImage[]): boolean;
  export function encodeCanvas(canvas: HTMLCanvasElement, quality: number): PageImage;
  export async function renderPdfPagesToImages(file: File): Promise<PageImage[]>;
  export async function imageFileToPageImage(file: File): Promise<PageImage>;
  ```

**Hintergrund:** `ocrPdf.ts:87-94` rendert bereits jede Seite auf einen Canvas, gedeckelt auf 6 Seiten und 2200 px. Neu ist nur, dass die Bitmap das Gerät verlässt — und damit ein Byte-Budget nötig wird, das der bisherige Code nicht kennt.

- [ ] **Step 1: Write the failing test**

`src/pdf/__tests__/imageBudget.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import {
  fitsBudget,
  JPEG_QUALITY_STEPS,
  MAX_IMAGE_PAGES,
  MAX_TOTAL_IMAGE_BYTES,
} from '../renderPages';

const page = (bytes: number) => ({ dataUrl: 'data:image/jpeg;base64,AAAA', bytes });

describe('Bildbudget', () => {
  it('erlaubt höchstens sechs Seiten', () => {
    expect(MAX_IMAGE_PAGES).toBe(6);
  });

  it('bleibt konservativ unter der Vercel-Body-Grenze', () => {
    expect(MAX_TOTAL_IMAGE_BYTES).toBeLessThanOrEqual(3_500_000);
  });

  it('akzeptiert, was ins Budget passt', () => {
    expect(fitsBudget([page(1_000_000), page(1_000_000)])).toBe(true);
  });

  it('lehnt ab, was das Budget sprengt', () => {
    expect(fitsBudget([page(2_000_000), page(2_000_000)])).toBe(false);
  });

  it('lehnt zu viele Seiten ab, auch wenn sie klein sind', () => {
    expect(fitsBudget(Array.from({ length: 7 }, () => page(1000)))).toBe(false);
  });

  it('kennt absteigende Qualitätsstufen für den zweiten Versuch', () => {
    expect(JPEG_QUALITY_STEPS.length).toBeGreaterThanOrEqual(2);
    expect([...JPEG_QUALITY_STEPS]).toEqual([...JPEG_QUALITY_STEPS].sort((a, b) => b - a));
    expect(JPEG_QUALITY_STEPS[0]).toBeLessThanOrEqual(0.85);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/pdf/__tests__/imageBudget.test.ts`
Expected: FAIL — `Failed to resolve import "../renderPages"`.

- [ ] **Step 3: Modul schreiben**

`src/pdf/renderPages.ts` — die Render-Schleife aus `ocrPdf.ts:60-115` wird hierher gezogen (gleiche Konstanten `MAX_CANVAS_DIM = 2200`, gleiche Skalierung `Math.min(2, MAX_CANVAS_DIM / max(w,h))`, Canvas nach jeder Seite nullen). Neu sind Budget und JPEG-Kodierung:

```ts
export type PageImage = { dataUrl: string; bytes: number };

/** Wie in ocrPdf: mehr als sechs Seiten sind bei einer Abrechnung nicht plausibel. */
export const MAX_IMAGE_PAGES = 6;

/**
 * Konservativ gewählt: Base64 bläht um ~33 %, und die Body-Grenze der
 * Function soll nicht der Ort sein, an dem ein Upload scheitert.
 */
export const MAX_TOTAL_IMAGE_BYTES = 3_500_000;

/** Absteigend: erst gute Qualität, dann kleiner, falls das Budget reißt. */
export const JPEG_QUALITY_STEPS = [0.82, 0.7, 0.6] as const;

export function fitsBudget(images: PageImage[]): boolean {
  if (images.length > MAX_IMAGE_PAGES) return false;
  return images.reduce((sum, image) => sum + image.bytes, 0) <= MAX_TOTAL_IMAGE_BYTES;
}

export function encodeCanvas(canvas: HTMLCanvasElement, quality: number): PageImage {
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return { dataUrl, bytes: base64.length };
}
```

Dazu `renderPdfPagesToImages(file)`, das über `JPEG_QUALITY_STEPS` iteriert, bis `fitsBudget` erfüllt ist, und `imageFileToPageImage(file)`, das ein Foto über `createImageBitmap` auf einen Canvas zeichnet (dabei auf `MAX_CANVAS_DIM` herunterskaliert) und dieselbe Kodierung nutzt. Schlägt `createImageBitmap` fehl, wird ein `Error` mit der Botschaft `IMAGE_DECODE_FAILED` geworfen — den fängt Task 4 ab und macht daraus die HEIC-Meldung.

`src/pdf/ocrPdf.ts` importiert danach `renderPdfPagesToImages` bzw. die geteilte Render-Hilfe statt eigener Schleife. Verhalten und Konstanten bleiben identisch — der bestehende OCR-Pfad darf sich nicht ändern.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/pdf/__tests__/imageBudget.test.ts && npm test`
Expected: PASS, und die bestehenden PDF-Tests bleiben grün.

- [ ] **Step 5: OCR-Pfad manuell gegenprüfen**

Run: `npm run dev`, ein gescanntes PDF hochladen, „Text automatisch erkennen" klicken.
Expected: Unverändertes Verhalten — die Extraktion des Render-Teils darf nichts kaputt gemacht haben.

- [ ] **Step 6: Commit**

```bash
git add src/pdf/renderPages.ts src/pdf/__tests__/imageBudget.test.ts src/pdf/ocrPdf.ts
git commit -m "refactor(pdf): render-schleife herauslösen und bildbudget einführen"
```

---

### Task 3: Rate Limiting

**Files:**
- Create: `supabase/migrations/20260728000000_rate_limits.sql`
- Create: `api/_lib/rateLimit.ts`
- Create: `api/_lib/__tests__/rateLimit.test.ts`
- Modify: `api/ocr-extract.ts`, `api/checkout.ts`, `api/verify.ts`, `api/track.ts`
- Modify: `src/i18n/de.ts`

**Interfaces:**
- Consumes: bestehende Supabase-Anbindung aus `api/_lib/analytics.ts`.
- Produces:
  ```ts
  export type RateLimitRule = { bucket: string; limit: number; windowSeconds: number };
  export type RateLimitOutcome = { allowed: boolean; retryAfterSeconds: number };
  export function clientIp(req: ApiRequest): string;
  export type BumpFn = (rule: RateLimitRule, identifier: string) => Promise<number>;
  export function enforceRateLimit(
    req: ApiRequest, res: ApiResponse, rule: RateLimitRule,
    onStoreFailure: 'allow' | 'deny', bump?: BumpFn
  ): Promise<boolean>;
  export const RATE_LIMITS: Record<'vision' | 'ocr' | 'checkout' | 'verify' | 'track', RateLimitRule>;
  ```
  `enforceRateLimit` gibt `true` zurück, wenn weitergearbeitet werden darf; bei `false` hat es bereits mit 429 (bzw. 503) geantwortet.

**Hintergrund:** Es gibt heute **kein** Rate Limiting (`api/ocr-extract.ts:12-13` und `api/_lib/http.ts:38-39` sagen das selbst), und `isSameOrigin` fällt offen aus (`api/_lib/http.ts:43`: `if (!raw) return true;`) — jedes `curl` ohne `Origin`-Header passiert. Betroffen sind nicht nur die KI-Endpunkte: `POST /api/checkout` ruft `stripe.promotionCodes.list` auf beliebige Nutzereingaben auf (`api/_lib/core.ts:73-80`), was einen Gutschein-Brute-Force erlaubt.

- [ ] **Step 1: Migration schreiben**

`supabase/migrations/20260728000000_rate_limits.sql`:

```sql
-- Fixed-window-Zähler für API-Rate-Limits.
-- Bewusst in der bereits genutzten Supabase-Instanz statt in einem neuen
-- Dienst: keine zusätzliche Abhängigkeit, EU-Region, bestehender AVV.
create table if not exists public.rate_limits (
  bucket text not null,
  identifier text not null,
  window_start timestamptz not null,
  hits integer not null default 0,
  primary key (bucket, identifier, window_start)
);

create index if not exists rate_limits_window_start_idx
  on public.rate_limits (window_start);

-- Atomar zählen und den Stand zurückgeben: ohne das ist der Zähler
-- unter Nebenläufigkeit wertlos.
create or replace function public.bump_rate_limit(
  p_bucket text,
  p_identifier text,
  p_window_seconds integer
) returns integer
language plpgsql
security definer
as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_hits integer;
begin
  insert into public.rate_limits (bucket, identifier, window_start, hits)
  values (p_bucket, p_identifier, v_window, 1)
  on conflict (bucket, identifier, window_start)
    do update set hits = public.rate_limits.hits + 1
  returning hits into v_hits;

  delete from public.rate_limits
    where window_start < now() - interval '1 day';

  return v_hits;
end;
$$;
```

- [ ] **Step 2: Write the failing test**

`api/_lib/__tests__/rateLimit.test.ts`:

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clientIp, RATE_LIMITS } from '../rateLimit.js';

const req = (headers: Record<string, string>) => ({ headers, method: 'POST' }) as never;

describe('clientIp', () => {
  it('bevorzugt den von Vercel gesetzten Header', () => {
    expect(clientIp(req({ 'x-vercel-forwarded-for': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' }))).toBe('9.9.9.9');
  });

  it('nimmt sonst den ersten Eintrag aus x-forwarded-for', () => {
    expect(clientIp(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2, 3.3.3.3' }))).toBe('1.1.1.1');
  });

  it('liefert einen stabilen Ersatzwert, wenn nichts da ist', () => {
    expect(clientIp(req({}))).toBe('unknown');
  });

  it('kürzt überlange Werte, damit sie keinen Schlüssel sprengen', () => {
    expect(clientIp(req({ 'x-forwarded-for': 'a'.repeat(500) })).length).toBeLessThanOrEqual(64);
  });
});

describe('RATE_LIMITS', () => {
  it('deckt alle kostenrelevanten Endpunkte ab', () => {
    expect(Object.keys(RATE_LIMITS).sort()).toEqual(['checkout', 'ocr', 'track', 'verify', 'vision']);
  });

  it('hält die KI-Endpunkte am kürzesten Zügel', () => {
    expect(RATE_LIMITS.vision.limit).toBeLessThanOrEqual(RATE_LIMITS.ocr.limit);
    expect(RATE_LIMITS.vision.limit).toBeLessThanOrEqual(10);
  });
});
```

Ein zweiter Block testet `enforceRateLimit` gegen einen gemockten Zähler. Damit der Test
nicht an der Supabase-Verdrahtung hängt, exportiert `rateLimit.ts` den Zähler als
injizierbare Abhängigkeit: `enforceRateLimit(req, res, rule, onStoreFailure, bump = bumpViaSupabase)`,
wobei `bump: (rule: RateLimitRule, identifier: string) => Promise<number>` die aktuelle
Trefferzahl im laufenden Fenster liefert.

```ts
import { enforceRateLimit, RATE_LIMITS } from '../rateLimit.js';

function fakeRes() {
  const sent: { status?: number; body?: unknown; headers: Record<string, string> } = { headers: {} };
  const res = {
    status(code: number) { sent.status = code; return res; },
    json(body: unknown) { sent.body = body; return res; },
    setHeader(name: string, value: string) { sent.headers[name] = String(value); },
  };
  return { res: res as never, sent };
}

const request = req({ 'x-forwarded-for': '5.5.5.5' });

describe('enforceRateLimit', () => {
  it('lässt unterhalb des Limits durch und antwortet nicht', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockResolvedValue(1);
    await expect(enforceRateLimit(request, res, RATE_LIMITS.vision, 'deny', bump)).resolves.toBe(true);
    expect(sent.status).toBeUndefined();
    expect(bump).toHaveBeenCalledWith(RATE_LIMITS.vision, '5.5.5.5');
  });

  it('lässt den letzten erlaubten Aufruf durch', async () => {
    const { res } = fakeRes();
    const bump = vi.fn().mockResolvedValue(RATE_LIMITS.vision.limit);
    await expect(enforceRateLimit(request, res, RATE_LIMITS.vision, 'deny', bump)).resolves.toBe(true);
  });

  it('antwortet oberhalb des Limits mit 429 und Retry-After', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockResolvedValue(RATE_LIMITS.vision.limit + 1);
    await expect(enforceRateLimit(request, res, RATE_LIMITS.vision, 'deny', bump)).resolves.toBe(false);
    expect(sent.status).toBe(429);
    expect(sent.body).toEqual({ error: 'rate_limited' });
    expect(Number(sent.headers['Retry-After'])).toBeGreaterThan(0);
    expect(Number(sent.headers['Retry-After'])).toBeLessThanOrEqual(RATE_LIMITS.vision.windowSeconds);
  });

  it('antwortet 503, wenn der Zähler ausfällt und deny gewählt ist', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockRejectedValue(new Error('supabase down'));
    await expect(enforceRateLimit(request, res, RATE_LIMITS.vision, 'deny', bump)).resolves.toBe(false);
    expect(sent.status).toBe(503);
  });

  it('lässt durch, wenn der Zähler ausfällt und allow gewählt ist', async () => {
    const { res, sent } = fakeRes();
    const bump = vi.fn().mockRejectedValue(new Error('supabase down'));
    await expect(enforceRateLimit(request, res, RATE_LIMITS.track, 'allow', bump)).resolves.toBe(true);
    expect(sent.status).toBeUndefined();
  });
});
```

Warum `deny` für die KI-Pfade: Fällt der Zähler aus, ist die Kostenbremse weg — dann ist
eine 503 das kleinere Übel als ein unbegrenzt aufrufbares Vision-Modell. Bei `/api/track`
gilt das Gegenteil: Telemetrie darf den Dienst nie blockieren.

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run api/_lib/__tests__/rateLimit.test.ts`
Expected: FAIL — `Failed to resolve import "../rateLimit.js"`.

- [ ] **Step 4: Modul schreiben**

`api/_lib/rateLimit.ts`:

```ts
export const RATE_LIMITS = {
  // Teuerstes Modell, teuerste Eingabe: der engste Zügel.
  vision: { bucket: 'vision', limit: 5, windowSeconds: 3600 },
  ocr: { bucket: 'ocr', limit: 10, windowSeconds: 3600 },
  // Ruft stripe.promotionCodes.list auf Nutzereingaben auf — Brute-Force-Ziel.
  checkout: { bucket: 'checkout', limit: 20, windowSeconds: 3600 },
  verify: { bucket: 'verify', limit: 60, windowSeconds: 3600 },
  track: { bucket: 'track', limit: 300, windowSeconds: 3600 },
} as const satisfies Record<string, RateLimitRule>;
```

`clientIp` liest `x-vercel-forwarded-for`, sonst den **ersten** Eintrag aus `x-forwarded-for` (auf Vercel setzt die Plattform diesen Header, der linke Eintrag ist der Client), kürzt auf 64 Zeichen und fällt auf `'unknown'` zurück. `enforceRateLimit` ruft `bump_rate_limit` per RPC auf, antwortet bei Überschreitung mit `429`, `Retry-After` und `{ error: 'rate_limited' }`, und behandelt einen Speicherfehler gemäß `onStoreFailure`.

- [ ] **Step 5: Endpunkte verdrahten**

In jedem Endpunkt direkt nach der Methodenprüfung:

```ts
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.ocr, 'deny'))) return;
```

`'deny'` für `ocr`, `vision`, `checkout` und `verify`; `'allow'` für `track` — Telemetrie darf den Dienst nie blockieren.

- [ ] **Step 6: Meldung ergänzen**

In `src/i18n/de.ts` im `pdf`-Block:

```ts
    rateLimited: 'Du hast in kurzer Zeit viele Prüfungen gestartet. Bitte versuche es in einer Stunde noch einmal — oder trag die Positionen von Hand ein, das geht sofort.',
```

Die Client-Funktionen in `src/payment/client.ts`, die diese Endpunkte aufrufen, geben bei Status 429 einen unterscheidbaren Fehler zurück, damit `PdfUpload` diese Meldung zeigen kann statt der generischen.

- [ ] **Step 7: Tests und Build**

Run: `npx vitest run api/_lib/__tests__/rateLimit.test.ts && npm test && npm run build`
Expected: Alles grün.

- [ ] **Step 8: Migration lokal anwenden und gegenprüfen**

Run: `npx supabase db push` (oder die im Repo übliche Migrationsroutine), dann von Hand:

```bash
for i in $(seq 1 12); do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:5173/api/ocr-extract \
    -H 'content-type: application/json' -d '{"statementText":"test"}'
done
```

Expected: Die ersten Aufrufe antworten wie bisher, ab dem elften kommt `429`.

- [ ] **Step 9: Commit**

```bash
git add supabase/migrations api/_lib/rateLimit.ts api/_lib/__tests__/rateLimit.test.ts api/ocr-extract.ts api/checkout.ts api/verify.ts api/track.ts src/i18n/de.ts src/payment/client.ts
git commit -m "feat(api): rate limiting für ki-, checkout- und tracking-endpunkte"
```

---

### Task 4: Bildinhalte in der KI-Schicht

**Files:**
- Modify: `api/_lib/ai.ts:92-100`, `:137`, `:186-189`
- Create: `api/_lib/__tests__/aiVision.test.ts`

**Interfaces:**
- Consumes: nichts.
- Produces:
  ```ts
  export type ToolCallImage = { mediaType: 'image/jpeg'; base64: string };
  // ToolCall bekommt zusätzlich: images?: ToolCallImage[]
  export const MAX_IMAGE_BYTES = 3_500_000;
  export function aiExtractPositionsFromImages(images: ToolCallImage[]): Promise<AiExtractedStatement>;
  ```

**Hintergrund:** `ToolCall.user` ist heute ein reiner String (`ai.ts:97`), und beide Transporte geben ihn direkt als Nachrichteninhalt weiter (`ai.ts:137` und `:186-189`). Bildunterstützung ist deshalb kein isolierter neuer Endpunkt, sondern eine Änderung an der geteilten Schnittstelle.

- [ ] **Step 1: Write the failing test**

`api/_lib/__tests__/aiVision.test.ts` prüft die Aufbereitung der Nachrichten, nicht das Modell:

```ts
import { describe, expect, it } from 'vitest';
import { buildAnthropicContent, MAX_IMAGE_BYTES } from '../ai.js';

const image = { mediaType: 'image/jpeg' as const, base64: 'AAAA' };

describe('buildAnthropicContent', () => {
  it('sendet reinen Text, wenn keine Bilder dabei sind', () => {
    expect(buildAnthropicContent('Bitte extrahieren', [])).toBe('Bitte extrahieren');
  });

  it('stellt Bilder vor den Text', () => {
    const content = buildAnthropicContent('Bitte extrahieren', [image, image]);
    expect(Array.isArray(content)).toBe(true);
    const blocks = content as Array<{ type: string }>;
    expect(blocks.map((b) => b.type)).toEqual(['image', 'image', 'text']);
  });

  it('nutzt base64-Quellen mit korrektem Medientyp', () => {
    const blocks = buildAnthropicContent('x', [image]) as Array<Record<string, unknown>>;
    expect(blocks[0]).toEqual({
      type: 'image',
      source: { type: 'base64', media_type: 'image/jpeg', data: 'AAAA' },
    });
  });

  it('kennt dieselbe Byte-Grenze wie der Client', () => {
    expect(MAX_IMAGE_BYTES).toBe(3_500_000);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run api/_lib/__tests__/aiVision.test.ts`
Expected: FAIL — `buildAnthropicContent is not a function`.

- [ ] **Step 3: Schnittstelle erweitern**

In `api/_lib/ai.ts`:

- `ToolCall` bekommt `images?: ToolCallImage[]`.
- `buildAnthropicContent(user, images)` exportieren; der Anthropic-Aufruf in Zeile 137 nutzt sie statt `content: call.user`.
- Der OpenAI-kompatible Transport (`ai.ts:186-189`) erhält den entsprechenden `image_url`-Block mit Data-URL. **Wichtig:** Der Default-Modellname dort (`google/gemma-4-31b-it:free`, `ai.ts:28`) ist keine Vision-Garantie. Deshalb wirft der OpenAI-Pfad bei gesetzten `images` ein `AiUnavailableError`, sofern `AI_MODEL` nicht explizit gesetzt ist — ein stilles Scheitern wäre schlimmer als eine klare 503.
- `aiExtractPositionsFromImages(images)` nutzt denselben Tool-Schema-Aufruf wie `aiExtractPositions`, nur mit Bildern statt Text, und läuft durch dieselbe Normalisierung inklusive `normalizeReceivedDate` (siehe Plan „Fristen-Kalender", Task 7).

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run api/_lib/__tests__/aiVision.test.ts && npm test`
Expected: PASS, bestehende KI-Tests unverändert grün.

- [ ] **Step 5: Commit**

```bash
git add api/_lib/ai.ts api/_lib/__tests__/aiVision.test.ts
git commit -m "feat(ai): bildinhalte in der geteilten ki-schicht"
```

---

### Task 5: Vision-Endpunkt

**Files:**
- Create: `api/vision-extract.ts`
- Modify: `vercel.json:4-7`
- Modify: `src/payment/client.ts`

**Interfaces:**
- Consumes: `enforceRateLimit`, `RATE_LIMITS.vision`, `aiExtractPositionsFromImages`, `isSameOrigin`.
- Produces:
  - `POST /api/vision-extract` mit `{ images: { mediaType, base64 }[] }` → `AiExtractedStatement`.
  - Client: `export async function runVisionExtract(images: PageImage[]): Promise<ExtractedStatement>`

- [ ] **Step 1: Endpunkt schreiben**

`api/vision-extract.ts` nach dem Muster von `api/ocr-extract.ts`, mit dieser Reihenfolge an Wächtern:

1. `req.method !== 'POST'` → 405
2. `enforceRateLimit(req, res, RATE_LIMITS.vision, 'deny')` → 429/503
3. `isSameOrigin(req)` → 403 (bleibt als schwache erste Hürde, ersetzt das Limit nicht)
4. Struktur prüfen: `images` ist ein Array mit 1..`MAX_IMAGE_PAGES` Einträgen, jeder mit `mediaType === 'image/jpeg'` und einem Base64-String → sonst 400
5. Summe der Base64-Längen ≤ `MAX_IMAGE_BYTES` → sonst 413
6. `isAiConfigured()` → 503
7. `aiExtractPositionsFromImages(images)`, Fehler über `insertError('vision_extract_failed', …)`

Der Endpunkt bleibt **kostenlos** — die Produktentscheidung „Scans funktionieren auch für freie Nutzer" (dokumentiert in `api/ocr-extract.ts:8-10`) gilt für Fotos genauso. Die Kostengrenze ist das Rate Limit, nicht die Paywall.

- [ ] **Step 2: Laufzeit konfigurieren**

In `vercel.json` ergänzen:

```json
    "api/vision-extract.ts": { "maxDuration": 60 },
    "api/ocr-extract.ts": { "maxDuration": 60 }
```

`ocr-extract.ts` fehlt heute in der Liste, ruft aber ein kostenpflichtiges Modell im Default-Timeout auf.

- [ ] **Step 3: Zeichenlimit-Konflikt beheben**

`src/pdf/ocrPdf.ts:113` kappt den Rohtext bei 150 000 Zeichen, `api/ocr-extract.ts:27` lehnt ab 60 000 ab — lange Scans scheitern deshalb **immer** mit 400. Die Client-Kappung wird auf `MAX_STATEMENT_CHARS` (60 000) gesenkt und die Konstante aus einer gemeinsamen Quelle gelesen, statt sie doppelt zu pflegen.

- [ ] **Step 4: Client-Funktion**

In `src/payment/client.ts` analog zu `runOcrExtract` (Zeile 203-211) eine `runVisionExtract(images)` ergänzen, die 429 als `rate_limited` und 413 als `images_too_large` unterscheidbar meldet.

- [ ] **Step 5: Tests und Build**

Run: `npm test && npm run build`
Expected: Grün.

- [ ] **Step 6: Commit**

```bash
git add api/vision-extract.ts vercel.json src/payment/client.ts src/pdf/ocrPdf.ts
git commit -m "feat(api): vision-extract-endpunkt für fotografierte abrechnungen"
```

---

### Task 6: Upload-Oberfläche

**Files:**
- Modify: `src/components/PdfUpload.tsx:30`, `:126`, `:153`, `:165-201`
- Modify: `src/i18n/de.ts`

**Interfaces:**
- Consumes: `classifyFile`, `isProbablyHeic`, `ACCEPT_ATTRIBUTE`, `renderPdfPagesToImages`, `imageFileToPageImage`, `runVisionExtract`.
- Produces: keine neuen exportierten Signaturen; `PdfUpload` behält seine Props.

- [ ] **Step 1: Annahme öffnen**

`accept={ACCEPT_ATTRIBUTE}` in Zeile 153. Die harte Prüfung in Zeile 30 wird ersetzt durch die Klassifikation, mit **sichtbarem** Ablehnungszweig — heute verschwindet eine abgelehnte Datei spurlos:

```ts
    const kind = classifyFile(file);
    if (kind === 'unsupported') {
      setState({ kind: 'error', message: de.pdf.unsupportedFile });
      return;
    }
```

Beide Eingänge (Dateiauswahl Zeile 30 und Drop Zeile 126) nutzen diesen Pfad.

- [ ] **Step 2: Bildpfad verdrahten**

Bei `kind === 'image'`: `imageFileToPageImage(file)` → Einwilligungsabfrage → `runVisionExtract([image])`. Bei mehreren gewählten Dateien werden bis zu `MAX_IMAGE_PAGES` Bilder gesammelt und gemeinsam gesendet. Wirft die Dekodierung `IMAGE_DECODE_FAILED` und `isProbablyHeic(file)` ist wahr, erscheint:

```ts
    heicNotSupported: 'Dieses Foto liegt im HEIC-Format vor, das dein Browser hier nicht öffnen kann. Schick es als JPEG — am iPhone: Einstellungen → Kamera → Formate → „Maximale Kompatibilität", oder das Bild einmal per E-Mail an dich selbst senden.',
```

- [ ] **Step 3: Einwilligung und Ergebnis**

Vor jedem Bildversand die bestehende Einwilligungsmechanik nutzen (wie `de.pdf.ocrAiConsent` heute), mit korrigiertem Text (Task 7). Die zurückgelieferten Positionen fließen über den bestehenden `onExtracted`-Pfad in den Prüfbogen und tragen dort den Hinweis:

```ts
    fromPhotoNotice: 'Aus deinem Foto gelesen — bitte kurz prüfen und bei Bedarf korrigieren.',
```

- [ ] **Step 4: Manuell durchspielen**

Run: `npm run dev`

1. JPEG einer Abrechnung hochladen → Positionen erscheinen im Prüfbogen mit Hinweis.
2. `.docx` hochladen → sichtbare Ablehnung, kein stilles Verschwinden.
3. HEIC hochladen (falls verfügbar) → die HEIC-Meldung, nicht die generische.
4. Elfmal hintereinander ein Foto senden → beim sechsten die Rate-Limit-Meldung.

- [ ] **Step 5: Commit**

```bash
git add src/components/PdfUpload.tsx src/i18n/de.ts
git commit -m "feat(upload): fotos annehmen, ablehnungen sichtbar machen"
```

---

### Task 7: Datenschutzaussage präzisieren

**Files:**
- Modify: `src/i18n/de.ts:7`, `:183`, `:214`
- Modify: `index.html:61`, `:98`
- Modify: `docs/seo/template.html:190`
- Modify: `src/legal/documents.ts` (Datenschutz-Abschnitt, aus Plan „Absender-Identität")

**Interfaces:** keine.

**Hintergrund:** Fünf Stellen behaupten heute pauschal, die Abrechnung verlasse das Gerät nicht — bei Bildversand ist das nicht mehr haltbar. Zusätzlich nennt `de.pdf.ocrAiConsent` (`de.ts:214`) „OpenAI (USA)", während der Code-Default Anthropic ist (`api/_lib/ai.ts:20`). Mit Bildern einer namentlich adressierten Abrechnung wiegt diese Falschangabe deutlich schwerer als mit Text.

- [ ] **Step 1: Aussagen präzisieren**

Die pauschale Aussage wird überall durch eine präzise ersetzt, die weiterhin ein starkes Verkaufsargument ist — und im Gegensatz zur alten auch stimmt. Muster für `de.ts:7`:

```ts
    heroText: 'Prüfe deine Abrechnung in 60 Sekunden – gegen den Betriebskostenspiegel des Deutschen Mieterbunds, die Betriebskostenverordnung und die Fristen des BGB. Kostenlos, ohne Registrierung. Die Prüfung selbst läuft vollständig in deinem Browser; nur wenn du ein Foto automatisch auslesen lässt, wird genau dieses Bild einmalig übertragen – auf deine ausdrückliche Bestätigung hin.',
```

Analog in `de.ts:183` (FAQ), `index.html:61` und `:98` (JSON-LD) sowie `docs/seo/template.html:190` (CTA-Zeile unter dem Knopf).

- [ ] **Step 2: Anbieter korrigieren**

`de.pdf.ocrAiConsent` (`de.ts:214`) nennt statt OpenAI den tatsächlichen Anbieter (Anthropic PBC, USA) und deckt beide Fälle ab — erkannter Text **und** Bild.

- [ ] **Step 3: Gegenprüfen**

Run: `grep -rn "OpenAI" src/ index.html docs/seo/template.html`
Expected: Keine Treffer mehr, außer dort, wo der OpenAI-kompatible Transport technisch gemeint ist (`api/_lib/ai.ts`).

Run: `grep -rn "verlässt de\(in\|n\) \(Gerät\|Browser\) nicht" src/ index.html docs/seo/template.html`
Expected: Keine Treffer mehr.

- [ ] **Step 4: SEO-Seiten neu erzeugen**

Run: `npm run generate:seo && npm run seo:verify`
Expected: Grün; die 21 Ratgeber-Seiten tragen die neue CTA-Zeile.

- [ ] **Step 5: Commit**

```bash
git add src/i18n/de.ts index.html docs/seo/template.html public/ratgeber src/legal/documents.ts
git commit -m "fix(datenschutz): aussage zum bildversand präzisieren, anbieter korrigieren"
```

---

### Task 8: Gesamtabnahme

**Files:** keine Änderung — reine Verifikation.

- [ ] **Step 1: Volle Testsuite, Build, Lint**

Run: `npm test && npm run build && npm run lint`
Expected: Alles grün.

- [ ] **Step 2: Echter Durchlauf mit einem Handyfoto**

Ein Foto einer echten Abrechnung (oder eines ausgedruckten Testdokuments) über `npm run dev` hochladen.
Expected: Positionen erscheinen mit Prüfhinweis; die Analyse läuft; das Ergebnis ist plausibel.

- [ ] **Step 3: Budgetgrenze prüfen**

Ein siebenseitiges PDF und ein sehr großes Foto (> 8 MP) hochladen.
Expected: Seiten werden auf sechs begrenzt, das Bild wird herunterskaliert, der Request bleibt unter 3,5 MB — nachvollziehbar im Netzwerk-Tab.

- [ ] **Step 4: Rate Limit im echten Fluss**

Sechs Bildextraktionen hintereinander auslösen.
Expected: Die sechste zeigt die deutsche Rate-Limit-Meldung, keinen technischen Fehler.

- [ ] **Step 5: Ergebnis festhalten**

Review-Abschnitt in `tasks/todo.md`: was gebaut wurde, was verifiziert ist, was offen bleibt (insbesondere: Deploy und Supabase-Migration in Produktion).
