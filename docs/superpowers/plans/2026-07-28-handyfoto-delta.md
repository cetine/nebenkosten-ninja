# Handyfoto (Delta) + offene Punkte — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Ersetzt `2026-07-28-handyfoto.md`.** Der ursprüngliche Plan entstand, bevor eine parallele Sitzung Junk-Vorabcheck, Excel/CSV-Import und freie KI-Erkennung gebaut hat. Was dort bereits existiert, wird hier übernommen statt neu gebaut.

**Goal:** Eine mit dem Handy abfotografierte Abrechnung führt zu einem vorbefüllten Prüfbogen; der kostenlose KI-Pfad bekommt eine echte Kostenbremse; und drei offene Punkte aus den Bausteinen 1 und 2 werden geschlossen.

**Architecture:** Der Upload-Pfad in `PdfUpload.tsx` verzweigt heute nach Tabelle und PDF; Bilder kommen als dritter Zweig dazu. Die Canvas-Render-Schleife, die bisher nur in `src/pdf/ocrPdf.ts` steckt, wird herausgelöst und für Fotos wie für textlose PDF-Seiten genutzt. `api/_lib/ai.ts` bekommt erstmals Bildinhalte — eine Änderung an `ToolCall` und beiden Transporten. Das Rate Limiting folgt dem Verfahren, das `tasks/todo.md` bereits festlegt: tageweiser Zähler pro IP über Supabase-REST, wie `api/_lib/analytics.ts`.

**Tech Stack:** TypeScript, React 19, pdfjs-dist, Vitest, Anthropic Messages API (Vision), Supabase REST.

## Global Constraints

- Kein Production-Deploy. Verifikation über `npm test`, `npm run build`, `npx eslint src api`, `npm run dev`.
- **Parallele Sitzung auf demselben Branch.** HEAD bewegt sich. Kein `git stash`, kein Rebase, kein `checkout`. Nur eigene Dateien committen.
- Diese Dateien gehören der parallelen Sitzung — nur anfassen, wo eine Aufgabe es ausdrücklich verlangt: `src/spreadsheet/`, `api/_lib/looksLikeStatement.ts`, `tasks/todo.md`.
- Keine neuen npm-Abhängigkeiten. Kein HEIC-Konverter (über ein Megabyte WASM).
- Bildbudget: höchstens 6 Seiten, zusammen höchstens 3,5 MB nach Base64.
- Rate Limiting fällt für KI-Endpunkte **geschlossen** aus (Speicher weg → 503), für `/api/track` **offen**.
- Bindende Terminologie unverändert: Ninja-Score, Schnell-Check, Komplett-Report, Widerspruchsbrief, Prüfbogen, Prüfbericht, Einwendungsfrist, Belegeinsicht.

## Was bereits existiert und übernommen wird

| Vorhanden | Datei | Konsequenz für diesen Plan |
|---|---|---|
| Junk-Vorabcheck als Kostenbremse, client + server | `api/_lib/looksLikeStatement.ts`, `api/ocr-extract.ts:38-41` | Der Bildpfad nutzt ihn **nicht** (auf einem Foto gibt es vor der Extraktion keinen Text). Das Rate Limit ist dort die einzige Bremse. |
| Freie KI-Erkennung ohne bezahlte Session | `api/ocr-extract.ts` | Der Vision-Endpunkt folgt derselben Produktentscheidung: kostenlos, aber limitiert. |
| Excel/CSV-Zweig im Upload | `src/spreadsheet/`, `PdfUpload.tsx:48-51` | Bilder kommen als dritter Zweig daneben, gleiches Muster. |
| Canvas-Render-Schleife | `src/pdf/ocrPdf.ts:77-99` | Wird herausgelöst, Verhalten bleibt identisch. |

---

### Task 1: Rate Limiting

**Files:**
- Create: `api/_lib/rateLimit.ts`, `api/_lib/__tests__/rateLimit.test.ts`
- Modify: `api/ocr-extract.ts`, `api/checkout.ts`, `api/verify.ts`, `api/track.ts`, `vercel.json`, `src/i18n/de.ts`, `src/payment/client.ts`
- Modify: `tasks/todo.md` (nur das Kästchen in Zeile 16 abhaken — es ist die Aufgabe, die dieser Task erledigt)

**Interfaces:**
- Consumes: das Supabase-REST-Muster aus `api/_lib/analytics.ts`.
- Produces:
  ```ts
  export type RateLimitRule = { bucket: string; limit: number; windowSeconds: number };
  export type BumpFn = (rule: RateLimitRule, identifier: string) => Promise<number>;
  export function clientIp(req: ApiRequest): string;
  export function enforceRateLimit(
    req: ApiRequest, res: ApiResponse, rule: RateLimitRule,
    onStoreFailure: 'allow' | 'deny', bump?: BumpFn
  ): Promise<boolean>;
  export const RATE_LIMITS: Record<'vision' | 'ocr' | 'checkout' | 'verify' | 'track', RateLimitRule>;
  ```
  Rückgabe `true` = weitermachen; bei `false` hat die Funktion bereits geantwortet.

**Hintergrund:** `tasks/todo.md:16` fordert genau das und ist unerledigt. Es gibt heute **kein** Rate Limiting (`api/ocr-extract.ts:13-14` und `api/_lib/http.ts:38-39` sagen das selbst). `isSameOrigin` fällt offen aus (`api/_lib/http.ts:43`: `if (!raw) return true;`) — jedes `curl` ohne `Origin` passiert. Betroffen ist nicht nur der KI-Pfad: `POST /api/checkout` ruft `stripe.promotionCodes.list` auf beliebige Nutzereingaben auf (`api/_lib/core.ts:73-80`), also Gutschein-Brute-Force.

- [ ] **Step 1: Write the failing test**

`api/_lib/__tests__/rateLimit.test.ts`:

```ts
import { describe, expect, it, vi } from 'vitest';
import { clientIp, enforceRateLimit, RATE_LIMITS } from '../rateLimit.js';

const req = (headers: Record<string, string>) => ({ headers, method: 'POST' }) as never;

function fakeRes() {
  const sent: { status?: number; body?: unknown; headers: Record<string, string> } = { headers: {} };
  const res = {
    status(code: number) { sent.status = code; return res; },
    json(body: unknown) { sent.body = body; return res; },
    setHeader(name: string, value: string) { sent.headers[name] = String(value); },
  };
  return { res: res as never, sent };
}

describe('clientIp', () => {
  it('bevorzugt den von Vercel gesetzten Header', () => {
    expect(clientIp(req({ 'x-vercel-forwarded-for': '9.9.9.9', 'x-forwarded-for': '1.1.1.1' }))).toBe('9.9.9.9');
  });

  it('nimmt sonst den ersten Eintrag aus x-forwarded-for', () => {
    expect(clientIp(req({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }))).toBe('1.1.1.1');
  });

  it('liefert einen stabilen Ersatzwert, wenn nichts da ist', () => {
    expect(clientIp(req({}))).toBe('unknown');
  });

  it('kürzt überlange Werte', () => {
    expect(clientIp(req({ 'x-forwarded-for': 'a'.repeat(500) })).length).toBeLessThanOrEqual(64);
  });
});

describe('RATE_LIMITS', () => {
  it('deckt alle kostenrelevanten Endpunkte ab', () => {
    expect(Object.keys(RATE_LIMITS).sort()).toEqual(['checkout', 'ocr', 'track', 'verify', 'vision']);
  });

  it('hält den Bildpfad am kürzesten Zügel', () => {
    expect(RATE_LIMITS.vision.limit).toBeLessThanOrEqual(RATE_LIMITS.ocr.limit);
  });
});

describe('enforceRateLimit', () => {
  const request = req({ 'x-forwarded-for': '5.5.5.5' });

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

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run api/_lib/__tests__/rateLimit.test.ts`
Expected: FAIL — `Failed to resolve import "../rateLimit.js"`.

- [ ] **Step 3: Implementieren**

`api/_lib/rateLimit.ts` nach dem Muster von `api/_lib/analytics.ts` (Supabase-REST mit Service-Role-Key, kein SDK). Tabelle `rate_limits` mit Primärschlüssel `(bucket, identifier, window_start)` und einer Postgres-Funktion `bump_rate_limit(p_bucket, p_identifier, p_window_seconds)`, die atomar hochzählt und den Stand zurückgibt — ohne Atomarität ist der Zähler unter Nebenläufigkeit wertlos. Die Migration gehört nach `supabase/migrations/`.

```ts
export const RATE_LIMITS = {
  vision: { bucket: 'vision', limit: 5, windowSeconds: 86_400 },
  ocr: { bucket: 'ocr', limit: 15, windowSeconds: 86_400 },
  checkout: { bucket: 'checkout', limit: 20, windowSeconds: 3_600 },
  verify: { bucket: 'verify', limit: 60, windowSeconds: 3_600 },
  track: { bucket: 'track', limit: 300, windowSeconds: 3_600 },
} as const satisfies Record<string, RateLimitRule>;
```

Tagesfenster für die KI-Pfade, weil `tasks/todo.md:16` einen tageweisen Zähler vorgibt. `clientIp` liest `x-vercel-forwarded-for`, sonst den **ersten** Eintrag aus `x-forwarded-for` (auf Vercel setzt die Plattform den Header, links steht der Client), kürzt auf 64 Zeichen, sonst `'unknown'`. Ist Supabase nicht konfiguriert (lokal, ohne Env), verhält sich `enforceRateLimit` wie `onStoreFailure` — im Dev-Betrieb also nicht blockierend für `track`, aber sperrend für die KI-Pfade; prüfe, dass die lokale Entwicklung damit noch funktioniert, und dokumentiere das Verhalten im Kopfkommentar.

- [ ] **Step 4: Endpunkte verdrahten**

In jedem Endpunkt direkt nach der Methodenprüfung, vor allen teuren Schritten:

```ts
  if (!(await enforceRateLimit(req, res, RATE_LIMITS.ocr, 'deny'))) return;
```

`'deny'` für `ocr`, `vision`, `checkout`, `verify`; `'allow'` für `track`.

- [ ] **Step 5: Nebenbaustellen im selben Pfad schließen**

- `vercel.json`: `maxDuration: 60` für `api/ocr-extract.ts` ergänzen — er ruft heute ein kostenpflichtiges Modell im Standard-Timeout auf.
- Zeichenlimit-Konflikt: Client kappt bei 150 000 (`src/pdf/extractPdf.ts:44` und `src/pdf/ocrPdf.ts:113`), Server lehnt ab 60 000 ab (`api/_lib/ai.ts:36`). Jeder Text dazwischen scheitert **immer** mit 400. Die Client-Kappung sinkt auf denselben Wert, gelesen aus einer geteilten Konstante statt doppelt gepflegt.
- `src/i18n/de.ts`: neue Meldung `pdf.rateLimited` — „Du hast heute schon mehrere Abrechnungen automatisch auslesen lassen. Morgen geht es weiter — oder trag die Positionen unten von Hand ein, das funktioniert sofort."
- `src/payment/client.ts`: Status 429 unterscheidbar melden, damit `PdfUpload` diese Meldung zeigt statt der generischen.

- [ ] **Step 6: Verifizieren**

Run: `npx vitest run api/_lib/__tests__/rateLimit.test.ts && npm test && npm run build && npx eslint src api`
Expected: alles grün.

Danach die Migration lokal anwenden und von Hand gegenprüfen:

```bash
for i in $(seq 1 17); do
  curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:5173/api/ocr-extract \
    -H 'content-type: application/json' -d '{"statementText":"Nebenkostenabrechnung Betriebskosten Abrechnungszeitraum Vorauszahlung Heizkosten Nachzahlung Wohnfläche"}'
done
```
Expected: ab dem 16. Aufruf `429`.

- [ ] **Step 7: Commit**

```bash
git add api/_lib/rateLimit.ts api/_lib/__tests__/rateLimit.test.ts supabase/migrations api/ocr-extract.ts api/checkout.ts api/verify.ts api/track.ts vercel.json src/i18n/de.ts src/payment/client.ts src/pdf/extractPdf.ts src/pdf/ocrPdf.ts tasks/todo.md
git commit -m "feat(api): tageweises rate limiting pro ip für die kostenrelevanten endpunkte"
```

---

### Task 2: Bilder annehmen

**Files:**
- Create: `src/upload/acceptedFiles.ts`, `src/upload/__tests__/acceptedFiles.test.ts`
- Modify: `src/components/PdfUpload.tsx:48-51`, `:162-166`, `:198`
- Modify: `src/i18n/de.ts`

**Interfaces:**
- Produces:
  ```ts
  export type FileKind = 'pdf' | 'spreadsheet' | 'image' | 'unsupported';
  export const ACCEPT_ATTRIBUTE: string;
  export function classifyFile(file: Pick<File, 'name' | 'type'>): FileKind;
  export function isProbablyHeic(file: Pick<File, 'name' | 'type'>): boolean;
  ```
  `classifyFile` ersetzt die verstreute Typprüfung; für `'spreadsheet'` delegiert es an das bestehende `isSpreadsheetFile` (`src/spreadsheet/parseSpreadsheet.ts:186-191`), damit es genau eine Wahrheit gibt.

**Hintergrund:** `PdfUpload.tsx:198` akzeptiert `application/pdf,.pdf,.xlsx,.xls,.csv`. Ein Foto fällt durch `file.type !== 'application/pdf'` (`:51`) — und zwar **stumm**: `handleFile` kehrt zurück, bevor irgendein Zustand gesetzt wird. Für die Nutzerin passiert schlicht nichts. Der Drop-Handler (`:162-166`) prüft gar nichts und reicht jede Datei durch.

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

  it('erkennt Tabellen weiterhin', () => {
    expect(classifyFile(f('kosten.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'))).toBe('spreadsheet');
    expect(classifyFile(f('kosten.csv', 'text/csv'))).toBe('spreadsheet');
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
    expect(classifyFile(f('brief.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'))).toBe('unsupported');
    expect(classifyFile(f('archiv.zip', 'application/zip'))).toBe('unsupported');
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
  it('nennt alle Typen einzeln statt image/*', () => {
    expect(ACCEPT_ATTRIBUTE).toContain('application/pdf');
    expect(ACCEPT_ATTRIBUTE).toContain('image/jpeg');
    expect(ACCEPT_ATTRIBUTE).toContain('.csv');
    expect(ACCEPT_ATTRIBUTE).not.toContain('image/*');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/upload/__tests__/acceptedFiles.test.ts`
Expected: FAIL — Modul fehlt.

- [ ] **Step 3: Modul schreiben und verdrahten**

`src/upload/acceptedFiles.ts` mit expliziter Allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/heic`, `image/heif`) statt `image/*`. Begründung im Kopfkommentar: Über die iOS-Dateien-App kommt HEIC, das Canvas in Chrome nicht dekodiert und die Vision-API nicht akzeptiert; es wird trotzdem als Bild klassifiziert, damit die Ablehnung eine hilfreiche Meldung tragen kann statt einer generischen.

In `PdfUpload.tsx` ersetzt `classifyFile` die Kette in `:48-51`, mit einem **sichtbaren** Ablehnungszweig:

```ts
    const kind = classifyFile(file);
    if (kind === 'unsupported') {
      setState({ kind: 'error', message: de.pdf.unsupportedFile });
      return;
    }
```

Derselbe Weg gilt für den Drop-Handler (`:162-166`). `accept={ACCEPT_ATTRIBUTE}` in `:198`.

Neue Texte in `src/i18n/de.ts`:

```ts
    unsupportedFile: 'Dieses Dateiformat kann ich nicht lesen. Lade die Abrechnung als PDF, Foto (JPG/PNG) oder Tabelle (Excel/CSV) hoch – oder trag die Positionen unten von Hand ein.',
    heicNotSupported: 'Dieses Foto liegt im HEIC-Format vor, das dein Browser hier nicht öffnen kann. Schick es als JPG – am iPhone unter Einstellungen › Kamera › Formate › „Maximale Kompatibilität", oder indem du das Bild einmal an dich selbst sendest.',
    fromPhotoNotice: 'Aus deinem Foto gelesen – bitte kurz prüfen und bei Bedarf korrigieren.',
```

- [ ] **Step 4: Verifizieren**

Run: `npx vitest run src/upload/ && npm test && npm run build`
Expected: grün. Im Dev-Server: eine `.docx` ablegen → sichtbare Meldung statt Stille.

- [ ] **Step 5: Commit**

```bash
git add src/upload src/components/PdfUpload.tsx src/i18n/de.ts
git commit -m "feat(upload): fotos annehmen und abgelehnte dateitypen sichtbar melden"
```

---

### Task 3: Seitenrendering herauslösen, Bildbudget

**Files:**
- Create: `src/pdf/renderPages.ts`, `src/pdf/__tests__/imageBudget.test.ts`
- Modify: `src/pdf/ocrPdf.ts:77-99`

**Interfaces:**
- Produces:
  ```ts
  export type PageImage = { dataUrl: string; bytes: number };
  export const MAX_IMAGE_PAGES = 6;
  export const MAX_TOTAL_IMAGE_BYTES = 3_500_000;
  export const JPEG_QUALITY_STEPS: readonly number[];
  export function fitsBudget(images: PageImage[]): boolean;
  export function encodeCanvas(canvas: HTMLCanvasElement, quality: number): PageImage;
  export async function renderPdfPagesToImages(file: File): Promise<PageImage[]>;
  export async function imageFileToPageImage(file: File): Promise<PageImage>;
  ```
  `imageFileToPageImage` wirft bei fehlgeschlagener Dekodierung einen `Error` mit der Nachricht `IMAGE_DECODE_FAILED` — den fängt Task 5 ab und macht daraus die HEIC-Meldung.

**Hintergrund:** `src/pdf/ocrPdf.ts:77-99` rendert bereits jede Seite auf ein Canvas, gedeckelt auf `MAX_OCR_PAGES = 6` und `MAX_CANVAS_DIM = 2200`, Skalierung `min(2, 2200/maxDim)`. Diese Konstanten und dieses Verhalten bleiben unverändert — sie ziehen nur um. Neu ist ausschließlich das Byte-Budget, das der OCR-Pfad nie brauchte, weil dort nur Text das Gerät verließ.

- [ ] **Step 1: Write the failing test**

`src/pdf/__tests__/imageBudget.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { fitsBudget, JPEG_QUALITY_STEPS, MAX_IMAGE_PAGES, MAX_TOTAL_IMAGE_BYTES } from '../renderPages';

const page = (bytes: number) => ({ dataUrl: 'data:image/jpeg;base64,AAAA', bytes });

describe('Bildbudget', () => {
  it('erlaubt höchstens sechs Seiten', () => {
    expect(MAX_IMAGE_PAGES).toBe(6);
  });

  it('bleibt konservativ unter der Body-Grenze', () => {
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
Expected: FAIL — Modul fehlt.

- [ ] **Step 3: Implementieren**

`src/pdf/renderPages.ts` mit `JPEG_QUALITY_STEPS = [0.82, 0.7, 0.6] as const`. `renderPdfPagesToImages` iteriert über die Stufen, bis `fitsBudget` erfüllt ist. `imageFileToPageImage` zeichnet ein Foto über `createImageBitmap` auf ein Canvas (auf `MAX_CANVAS_DIM` herunterskaliert) und nutzt dieselbe Kodierung. `src/pdf/ocrPdf.ts` importiert die geteilte Render-Hilfe, statt selbst zu rendern — Verhalten und Konstanten bleiben identisch.

- [ ] **Step 4: Verifizieren**

Run: `npx vitest run src/pdf/ && npm test && npm run build`
Expected: grün. Im Dev-Server ein gescanntes PDF hochladen und „Text automatisch erkennen" klicken — der OCR-Pfad muss sich unverändert verhalten.

- [ ] **Step 5: Commit**

```bash
git add src/pdf/renderPages.ts src/pdf/__tests__/imageBudget.test.ts src/pdf/ocrPdf.ts
git commit -m "refactor(pdf): render-schleife herauslösen und bildbudget einführen"
```

---

### Task 4: Bildinhalte in der KI-Schicht

**Files:**
- Modify: `api/_lib/ai.ts:92-100`, `:137`, `:186-189`
- Create: `api/_lib/__tests__/aiVision.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type ToolCallImage = { mediaType: 'image/jpeg'; base64: string };
  // ToolCall bekommt zusätzlich: images?: ToolCallImage[]
  export const MAX_IMAGE_BYTES = 3_500_000;
  export function buildAnthropicContent(user: string, images: ToolCallImage[]): unknown;
  export function aiExtractPositionsFromImages(images: ToolCallImage[]): Promise<AiExtractedStatement>;
  ```

**Hintergrund:** `ToolCall.user` ist ein reiner String (`ai.ts:96`), beide Transporte geben ihn direkt als Nachrichteninhalt weiter (`ai.ts:137` und `:186-189`). Bildunterstützung ist deshalb kein isolierter Endpunkt, sondern eine Änderung an der geteilten Schnittstelle.

- [ ] **Step 1: Write the failing test**

`api/_lib/__tests__/aiVision.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { buildAnthropicContent, MAX_IMAGE_BYTES } from '../ai';

const image = { mediaType: 'image/jpeg' as const, base64: 'AAAA' };

describe('buildAnthropicContent', () => {
  it('sendet reinen Text, wenn keine Bilder dabei sind', () => {
    expect(buildAnthropicContent('Bitte extrahieren', [])).toBe('Bitte extrahieren');
  });

  it('stellt Bilder vor den Text', () => {
    const blocks = buildAnthropicContent('Bitte extrahieren', [image, image]) as Array<{ type: string }>;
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

- [ ] **Step 3: Implementieren**

`ToolCall` bekommt `images?: ToolCallImage[]`. Der Anthropic-Aufruf (`ai.ts:137`) nutzt `buildAnthropicContent`. Der OpenAI-kompatible Transport erhält den entsprechenden `image_url`-Block mit Data-URL — **aber** er wirft bei gesetzten `images` ein `AiUnavailableError`, solange `AI_MODEL` nicht ausdrücklich gesetzt ist: Der dortige Default `google/gemma-4-31b-it:free` (`ai.ts:28`) ist keine Vision-Garantie, und ein stilles Scheitern wäre schlimmer als eine klare 503. `aiExtractPositionsFromImages` nutzt dasselbe Tool-Schema wie `aiExtractPositions` und dieselbe Normalisierung inklusive `normalizeReceivedDate`.

- [ ] **Step 4: Verifizieren**

Run: `npx vitest run api/_lib/ && npm test && npm run build`
Expected: grün, bestehende KI-Tests unverändert.

- [ ] **Step 5: Commit**

```bash
git add api/_lib/ai.ts api/_lib/__tests__/aiVision.test.ts
git commit -m "feat(ai): bildinhalte in der geteilten ki-schicht"
```

---

### Task 5: Vision-Endpunkt und Verdrahtung

**Files:**
- Create: `api/vision-extract.ts`
- Modify: `vercel.json`, `src/payment/client.ts`, `src/components/PdfUpload.tsx`, `src/i18n/de.ts`

**Interfaces:**
- Consumes: `enforceRateLimit`, `RATE_LIMITS.vision`, `aiExtractPositionsFromImages`, `renderPdfPagesToImages`, `imageFileToPageImage`.
- Produces: `POST /api/vision-extract` mit `{ images: { mediaType, base64 }[] }` → `AiExtractedStatement`; clientseitig `runVisionExtract(images: PageImage[]): Promise<ExtractedStatement>`.

**Hintergrund:** Der Junk-Vorabcheck greift hier nicht — auf einem Foto gibt es vor der Extraktion keinen Text. Das Rate Limit aus Task 1 ist deshalb die einzige Kostenbremse dieses Endpunkts, und sein Limit ist entsprechend das strengste.

- [ ] **Step 1: Endpunkt schreiben**

`api/vision-extract.ts` nach dem Muster von `api/ocr-extract.ts`, Wächter in dieser Reihenfolge:

1. `req.method !== 'POST'` → 405
2. `enforceRateLimit(req, res, RATE_LIMITS.vision, 'deny')` → 429/503
3. `isSameOrigin(req)` → 403 (schwache erste Hürde, ersetzt das Limit nicht)
4. `images` ist ein Array mit 1..`MAX_IMAGE_PAGES` Einträgen, jeder mit `mediaType === 'image/jpeg'` und Base64-String → sonst 400
5. Summe der Base64-Längen ≤ `MAX_IMAGE_BYTES` → sonst 413
6. `isAiConfigured()` → 503
7. `aiExtractPositionsFromImages(images)`, Fehler über `insertError('vision_extract_failed', …)`

`vercel.json` bekommt `maxDuration: 60` für den neuen Endpunkt.

- [ ] **Step 2: Client verdrahten**

`runVisionExtract` in `src/payment/client.ts` analog zu `runOcrExtract`, mit unterscheidbaren Fehlern für 429 (`rate_limited`) und 413 (`images_too_large`).

In `PdfUpload.tsx` der dritte Zweig: bei `kind === 'image'` → `imageFileToPageImage(file)` → Einwilligungsabfrage mit demselben Muster wie `de.pdf.ocrAiConsent` → `runVisionExtract`. Wirft die Dekodierung `IMAGE_DECODE_FAILED` und `isProbablyHeic(file)` ist wahr, erscheint `de.pdf.heicNotSupported` statt der generischen Meldung. Die übernommenen Positionen tragen den Hinweis `de.pdf.fromPhotoNotice`.

Ereignisname `image_uploaded` in `src/analytics/track.ts` **und** in der serverseitigen Allow-Liste `api/_lib/analytics.ts` ergänzen — sonst verwirft der Server das Ereignis stillschweigend.

- [ ] **Step 3: Verifizieren**

Run: `npm test && npm run build && npx eslint src api`
Expected: grün.

Im Dev-Server: ein JPEG einer Abrechnung hochladen → Positionen erscheinen mit Prüfhinweis. Ein siebenseitiges PDF und ein sehr großes Foto → Seiten auf sechs begrenzt, Request bleibt unter 3,5 MB (im Netzwerk-Tab belegen). Sechs Bildextraktionen hintereinander → die sechste zeigt die deutsche Rate-Limit-Meldung.

- [ ] **Step 4: Commit**

```bash
git add api/vision-extract.ts vercel.json src/payment/client.ts src/components/PdfUpload.tsx src/i18n/de.ts src/analytics/track.ts api/_lib/analytics.ts
git commit -m "feat(api): vision-extract für abfotografierte abrechnungen"
```

---

### Task 6: Datenschutzaussagen präzisieren

**Files:**
- Modify: `src/i18n/de.ts:44`, `:169`, `:220`
- Modify: `src/legal/documents.ts` (Datenschutz), danach `npm run generate:seo`

**Hintergrund:** Zwei Widersprüche stehen heute nebeneinander. `de.ts:169` behauptet absolut „Die Analyse läuft vollständig in deinem Browser – nichts wird an Server übertragen", während die FAQ (`de.ts:189`) die zwei Ausnahmen korrekt benennt. Und `de.ts:44` sagt „Die Datei bleibt auf deinem Gerät" — mit Bildversand stimmt das nicht mehr. Zusätzlich nennt `de.ts:220` fest „Anthropic PBC (USA)", obwohl `AI_PROVIDER` den Server auf einen OpenAI-kompatiblen Endpunkt umschalten kann (`api/_lib/ai.ts:106-108`).

- [ ] **Step 1: Aussagen korrigieren**

`de.ts:169` und `:44` werden präzise statt absolut: Prüfung, Regel-Engine, PDF-Textextraktion, Tabellen-Import und die On-Device-OCR laufen im Browser; es gibt genau zwei ausdrücklich einwilligungspflichtige Ausnahmen — die KI-Erkennung, wenn die automatische Zuordnung scheitert oder ein Foto hochgeladen wird, und die KI-Ausformulierung im Komplett-Report. Die Aussage bleibt ein starkes Argument, sie muss nur stimmen.

`de.ts:220` und der Datenschutz-Abschnitt in `src/legal/documents.ts` müssen mit der tatsächlichen Konfiguration übereinstimmen. Zwei Wege, entscheide begründet und halte es im Bericht fest: entweder `AI_PROVIDER`/`AI_MODEL` in Produktion auf Anthropic festnageln und das in `.env.example` dokumentieren, sodass der Text stimmt — oder den Text anbieterneutral formulieren und den konkreten Anbieter nur in der Datenschutzerklärung nennen. Der erste Weg ist ehrlicher gegenüber der Einwilligung.

- [ ] **Step 2: Gegenprüfen**

Run: `grep -rn "nichts wird an Server\|bleibt auf deinem Gerät\|verlässt dein" src/ index.html public/llms.txt`
Expected: keine absolute Aussage mehr.

Run: `npm run generate:seo && npm run seo:verify && npm test && npm run build`
Expected: grün.

- [ ] **Step 3: Commit**

```bash
git add src/i18n/de.ts src/legal/documents.ts public .env.example
git commit -m "fix(datenschutz): aussagen zum bildversand präzisieren"
```

---

### Task 7: Pflicht-Checkbox für den Widerrufsverzicht

**Files:**
- Modify: `src/components/Paywall.tsx`, `src/i18n/de.ts`
- Modify: `src/legal/documents.ts` (AGB § 5 und Widerrufsbelehrung), danach `npm run generate:seo`
- Modify: `docs/stripe-go-live.md`

**Hintergrund und Entscheidung des Auftraggebers:** AGB § 5 (`src/legal/documents.ts`) und die Widerrufsbelehrung behaupten beide, die Zustimmung nach § 356 Abs. 5 BGB werde „vor jedem Kauf im Stripe-Checkout ausdrücklich" eingeholt. Tatsächlich steht dort nur ein statischer Satz über dem Bezahlbutton (`api/_lib/core.ts:130-136`). § 356 Abs. 5 verlangt drei Dinge: eine ausdrückliche Zustimmung zum vorzeitigen Beginn (Nr. 1), eine **separate** Bestätigung, dass die Kundin dadurch ihr Widerrufsrecht verliert (Nr. 2), und beides nochmals auf dauerhaftem Datenträger (Nr. 3). Nr. 2 existiert nirgends. Der Auftraggeber hat entschieden: Die Doppelerklärung wird auf der eigenen Paywall eingeholt, vor dem Redirect — dort gehört der Text uns.

- [ ] **Step 1: Checkbox einbauen**

In `src/components/Paywall.tsx` eine Pflicht-Checkbox oberhalb des Kaufknopfes. Der Knopf ist deaktiviert, solange sie nicht gesetzt ist, mit sichtbarer Begründung (nicht nur `disabled` — ein Knopf, der ohne Erklärung nicht reagiert, ist eine Sackgasse). Text:

```ts
    widerrufConsent: 'Ich verlange ausdrücklich, dass ihr vor Ablauf der Widerrufsfrist mit der Bereitstellung des Komplett-Reports beginnt. Mir ist bekannt, dass ich mit Beginn der Bereitstellung mein Widerrufsrecht verliere (§ 356 Abs. 5 BGB).',
    widerrufConsentRequired: 'Bitte bestätige das, damit wir den Report sofort freischalten dürfen.',
```

Die Checkbox ist barrierefrei mit dem Knopf verknüpft (`aria-describedby` auf die Begründung), und ihr Zustand fließt **nicht** in `localStorage` — sie wird bei jedem Kauf neu verlangt.

- [ ] **Step 2: Texte in Einklang bringen**

AGB § 5 und die Widerrufsbelehrung in `src/legal/documents.ts` beschreiben ab jetzt, was tatsächlich passiert: Die Doppelerklärung wird vor dem Bezahlvorgang auf der Seite selbst eingeholt. Der Verweis auf den Stripe-Checkout entfällt bzw. wird ergänzt.

Für Nr. 3 (dauerhafter Datenträger) hält `docs/stripe-go-live.md` fest, dass die Stripe-Beleg-E-Mail diese Bestätigung heute **nicht** trägt, und was zu tun wäre (Beleg-Fußzeile im Dashboard oder eine eigene Bestätigungs-Mail). Das ist bewusst ein dokumentierter offener Punkt, keine stille Lücke.

- [ ] **Step 3: Verifizieren**

Run: `npm test && npm run build && npx eslint src api && npm run generate:seo && npm run seo:verify`
Expected: grün.

Im Dev-Server: Paywall öffnen → Kaufknopf ist gesperrt, Begründung sichtbar → Checkbox setzen → Kauf im Demo-Modus läuft durch. Nach einem Reset ist die Checkbox wieder leer.

- [ ] **Step 4: Commit**

```bash
git add src/components/Paywall.tsx src/i18n/de.ts src/legal/documents.ts docs/stripe-go-live.md public
git commit -m "feat(paywall): doppelerklärung nach §356 abs. 5 bgb vor dem kauf einholen"
```

---

### Task 8: Fehlklassifikation bei unbekannter Stripe-Session

**Files:**
- Modify: `api/_lib/core.ts` (`verifySession`), `api/verify.ts`
- Modify: `api/_lib/__tests__/core.test.ts`

**Hintergrund:** Der Drei-Zustands-Vertrag aus dem Fristen-Kalender-Baustein (bestätigt / abgelehnt / unbekannt) wird an einer unberührten Stelle unterlaufen. `api/_lib/core.ts:166` ruft `stripe.checkout.sessions.retrieve(sessionId)` ohne eigenes `try/catch`. Für eine nicht existente Session wirft der SDK-Aufruf, `api/verify.ts` antwortet 500, und der Client klassifiziert das als „unbekannt" statt „abgelehnt". Folge: ein erfundener oder verwaister Freischaltungs-Anspruch wird nie gelöscht, und die Nutzerin liest dauerhaft „Verbindungsproblem, dein Kauf ist nicht verloren" — obwohl es dort keinen Kauf gibt.

- [ ] **Step 1: Write the failing test**

In `api/_lib/__tests__/core.test.ts` ergänzen: Ein Test, der `stripe.checkout.sessions.retrieve` mit einem Stripe-Fehler vom Typ `resource_missing` ablehnen lässt und erwartet, dass `verifySession` ein sauberes `{ paid: false }` zurückgibt statt zu werfen. Ein zweiter Test lässt einen echten Infrastrukturfehler (z. B. `StripeConnectionError`) werfen und erwartet, dass er **nicht** verschluckt wird — sonst wäre die Unterscheidung wieder weg.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run api/_lib/__tests__/core.test.ts`
Expected: FAIL — der `resource_missing`-Fall wirft heute durch.

- [ ] **Step 3: Implementieren**

`verifySession` fängt gezielt Stripes `resource_missing` ab (Fehlercode prüfen, nicht die Meldung parsen) und behandelt es als eindeutige Ablehnung. Alle anderen Fehler bleiben Fehler und führen weiter zu 500 — das ist genau der Fall, für den „unbekannt" gedacht ist.

- [ ] **Step 4: Verifizieren**

Run: `npm test && npm run build`
Expected: grün.

- [ ] **Step 5: Commit**

```bash
git add api/_lib/core.ts api/verify.ts api/_lib/__tests__/core.test.ts
git commit -m "fix(payment): unbekannte stripe-session als ablehnung statt als serverfehler"
```

---

### Task 9: Gesamtabnahme

**Files:** keine Änderung — reine Verifikation.

- [ ] **Step 1: Volle Suite**

Run: `npm test && npm run build && npx eslint src api`
Expected: grün. (Ein Lint-Fehler in `src/spreadsheet/` gehört der parallelen Sitzung.)

- [ ] **Step 2: Echter Durchlauf mit einem Handyfoto**

Foto einer Abrechnung über `npm run dev` hochladen. Expected: Positionen erscheinen mit Prüfhinweis, die Analyse läuft, das Ergebnis ist plausibel.

- [ ] **Step 3: Budget- und Limitgrenzen**

Siebenseitiges PDF und sehr großes Foto → auf sechs Seiten begrenzt, unter 3,5 MB. Sechs Bildextraktionen → die sechste antwortet 429 mit deutscher Meldung.

- [ ] **Step 4: Kaufpfad**

Demo-Kauf mit gesetzter Widerrufs-Checkbox → Freischaltung. Ohne Checkbox → Knopf gesperrt mit Begründung.

- [ ] **Step 5: Ergebnis festhalten**

Review-Abschnitt in `tasks/todo.md` ergänzen, ohne die Einträge der parallelen Sitzung anzutasten.
