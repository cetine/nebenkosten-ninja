# Absender-Identität & Rechtsseiten — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Impressum, Datenschutz, AGB und eine neu geschriebene Widerrufsbelehrung werden als statische, crawlbare HTML-Seiten ausgeliefert und von jeder Seite verlinkt; der Stripe-Checkout zeigt eine konsistente Absender-Identität.

**Architecture:** Die Rechtstexte ziehen aus den JSX-Akkordeons in `src/components/Layout.tsx` in ein reines Datenmodul (`src/legal/documents.ts`). Das bestehende SEO-Skript `scripts/generate-kostenarten.mjs` rendert daraus vier Seiten nach `public/` — mit demselben Shell-Trick, den `renderHub` schon nutzt — und nimmt sie in `public/sitemap.xml` auf. Der Footer in `docs/seo/template.html` und in `Layout.tsx` verlinkt sie. Stripe bekommt `branding_settings.display_name` pro Session; Descriptor-Prefix und Account-Name sind Dashboard-Schritte und werden im Runbook dokumentiert.

**Tech Stack:** TypeScript, React 19, Vite, Vitest, Node-Skript mit Type-Stripping (`.mjs` importiert `.ts` direkt — siehe `scripts/generate-kostenarten.mjs:21`), Stripe SDK 22.2.0.

## Global Constraints

- Kein Production-Deploy in diesem Plan. Verifikation läuft über `npm test`, `npm run build`, `npm run generate:seo` und `npm run dev`.
- Keine Änderung an Stripe-Dashboard-Einstellungen durch Code. Dashboard-Schritte werden nur dokumentiert.
- Descriptor-Grenzen: `api/_lib/core.ts:56-61` kürzt das Suffix auf **10 Zeichen**; Stripe deckelt Prefix + Suffix auf **22**. Verwendetes Suffix: `NKNINJA` (7 Zeichen).
- Deploy-Reihenfolge (im Runbook festzuhalten): Dashboard-Prefix zuerst, `STRIPE_STATEMENT_SUFFIX` danach. Umgekehrt lehnt Stripe jede Session ab (`api/_lib/core.ts:50-55`).
- Dachmarken-Name **Klartext** ist bis zur DPMA-Recherche ein Platzhalter. Er steht deshalb an genau einer Stelle im Code (`UMBRELLA_BRAND` in `src/legal/documents.ts`) und sonst nirgends.
- Bindende Terminologie unverändert: Ninja-Score, Schnell-Check, Komplett-Report, Widerspruchsbrief, Prüfbogen, Prüfbericht, Einwendungsfrist, Belegeinsicht.
- Rechtstexte werden nirgends dupliziert. `src/legal/documents.ts` ist die einzige Quelle.

---

## File Structure

| Datei | Verantwortung |
|---|---|
| `src/legal/documents.ts` (neu) | Die vier Rechtstexte als Daten: `slug`, `title`, `metaDescription`, `bodyHtml`. Einzige Quelle der Wahrheit. |
| `src/legal/__tests__/documents.test.ts` (neu) | Struktur- und Pflichtinhaltsprüfung der vier Dokumente. |
| `scripts/generate-kostenarten.mjs` (ändern) | Zusätzlich `renderLegalPage()`; schreibt `public/impressum.html` u. a. und nimmt die vier URLs in die Sitemap auf. |
| `docs/seo/template.html` (ändern) | Footer bekommt die vier Rechtslinks — wirkt auf alle 21 Ratgeber-Seiten und den Hub. |
| `src/components/Layout.tsx` (ändern) | `LegalSection`-Akkordeons raus, vier `<a>`-Links rein. Datei schrumpft von 216 auf ca. 90 Zeilen. |
| `api/_lib/core.ts` (ändern) | `branding_settings.display_name` in der Checkout-Session. |
| `api/_lib/__tests__/core.test.ts` (ändern) | Test für den neuen Session-Parameter. |
| `docs/stripe-go-live.md` (ändern) | Deploy-Reihenfolge, Rollback, Dashboard-Schritte, Descriptor-Rechnung. |

---

### Task 1: Rechtstexte als Datenmodul

**Files:**
- Create: `src/legal/documents.ts`
- Create: `src/legal/__tests__/documents.test.ts`

**Interfaces:**
- Consumes: nichts.
- Produces:
  ```ts
  export type LegalSlug = 'impressum' | 'datenschutz' | 'agb' | 'widerruf';
  export type LegalDocument = {
    slug: LegalSlug;
    title: string;          // <title> und <h1>
    metaDescription: string;
    bodyHtml: string;       // semantisches HTML, ohne <main>-Wrapper
  };
  export const UMBRELLA_BRAND: string;
  export const LEGAL_DOCUMENTS: LegalDocument[];
  export function legalDocument(slug: LegalSlug): LegalDocument;
  ```

- [ ] **Step 1: Write the failing test**

`src/legal/__tests__/documents.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS, legalDocument, UMBRELLA_BRAND } from '../documents';

describe('LEGAL_DOCUMENTS', () => {
  it('enthält genau die vier Pflichtdokumente', () => {
    expect(LEGAL_DOCUMENTS.map((d) => d.slug)).toEqual([
      'impressum',
      'datenschutz',
      'agb',
      'widerruf',
    ]);
  });

  it('gibt jedem Dokument Titel, Beschreibung und Inhalt', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      expect(doc.title.length).toBeGreaterThan(3);
      expect(doc.metaDescription.length).toBeGreaterThan(30);
      expect(doc.bodyHtml.length).toBeGreaterThan(200);
    }
  });

  it('enthält keine unaufgelösten Platzhalter', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      expect(doc.bodyHtml).not.toMatch(/\{\{[A-Z_]+\}\}/);
      expect(doc.bodyHtml).not.toMatch(/TODO|TBD|Lorem ipsum/i);
    }
  });

  it('nennt im Impressum die Pflichtangaben nach § 5 DDG', () => {
    const impressum = legalDocument('impressum');
    expect(impressum.bodyHtml).toContain('Enver Cetin');
    expect(impressum.bodyHtml).toContain('Lärchenstraße 20C');
    expect(impressum.bodyHtml).toContain('84435 Lengdorf');
    expect(impressum.bodyHtml).toContain('kontakt@nebenkosten-ninja.de');
    expect(impressum.bodyHtml).toContain('§ 19 UStG');
  });

  it('nennt die Dachmarke im Impressum', () => {
    expect(legalDocument('impressum').bodyHtml).toContain(UMBRELLA_BRAND);
  });

  it('wirft bei unbekanntem Slug', () => {
    // @ts-expect-error absichtlich ungültiger Slug
    expect(() => legalDocument('gibtsnicht')).toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/legal/__tests__/documents.test.ts`
Expected: FAIL — `Failed to resolve import "../documents"`.

- [ ] **Step 3: Write the module**

`src/legal/documents.ts`. Impressum, Datenschutz und AGB werden **wortgleich** aus `src/components/Layout.tsx:83-208` übernommen; die JSX-Konstrukte `<br />`, `{' '}` und `{de.app.disclaimer}` werden dabei zu reinem HTML aufgelöst. Der Datenschutz-Abschnitt „Optionale KI-Auswertung" wird auf den tatsächlichen Anbieter korrigiert (Code-Default ist Anthropic, `api/_lib/ai.ts:20`) — heute steht dort fälschlich OpenAI. `widerruf` ist neu (Task 2) und bleibt in diesem Schritt ein absichtlich leerer Eintrag, den Task 2 füllt.

```ts
/**
 * Die vier Pflicht-Rechtstexte als Daten — einzige Quelle der Wahrheit.
 * Gerendert werden sie von scripts/generate-kostenarten.mjs zu statischem
 * HTML unter /impressum, /datenschutz, /agb und /widerruf. Bewusst reines
 * HTML statt JSX: ein Crawler ohne JavaScript muss den Text sehen (§ 5 DDG).
 */

export type LegalSlug = 'impressum' | 'datenschutz' | 'agb' | 'widerruf';

export type LegalDocument = {
  slug: LegalSlug;
  title: string;
  metaDescription: string;
  bodyHtml: string;
};

/**
 * Gemeinsamer Absender für Nebenkosten-Ninja und Vertragsklar.
 * ARBEITSNAME — vor Verwendung auf Belegen ist eine DPMA-Recherche
 * (Klassen 42 und 45) nötig; siehe docs/superpowers/specs/2026-07-28-echtes-produkt-design.md.
 */
export const UMBRELLA_BRAND = 'Klartext';

const IMPRESSUM = `
<h2>Angaben gemäß § 5 DDG</h2>
<p>
  Enver Cetin<br />
  Lärchenstraße 20C<br />
  84435 Lengdorf<br />
  Deutschland
</p>
<p>
  Nebenkosten-Ninja ist ein Produkt von ${UMBRELLA_BRAND}, dem Einzelunternehmen
  von Enver Cetin. Unter derselben Firmierung erscheint auch das Schwesterprodukt
  Vertragsklar — deshalb kann auf Ihrem Kontoauszug und in der Zahlungsbestätigung
  ${UMBRELLA_BRAND} als Absender stehen.
</p>
<h3>Kontakt</h3>
<p>E-Mail: <a href="mailto:kontakt@nebenkosten-ninja.de">kontakt@nebenkosten-ninja.de</a></p>
<h3>Umsatzsteuer</h3>
<p>Kleinunternehmer gemäß § 19 UStG – es wird keine Umsatzsteuer ausgewiesen.</p>
<h3>Verantwortlich für den Inhalt gemäß § 18 Abs. 2 MStV</h3>
<p>Enver Cetin (Anschrift wie oben)</p>
<h3>EU-Streitschlichtung</h3>
<p>
  Die Europäische Kommission stellt eine Plattform zur Online-Streitbeilegung (OS)
  bereit: <a href="https://ec.europa.eu/consumers/odr/" target="_blank" rel="noopener noreferrer">ec.europa.eu/consumers/odr</a>.
  Unsere E-Mail-Adresse finden Sie oben.
</p>
<h3>Verbraucherstreitbeilegung</h3>
<p>
  Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer
  Verbraucherschlichtungsstelle teilzunehmen.
</p>
`.trim();
```

Datenschutz und AGB analog als `const DATENSCHUTZ` / `const AGB` — Text 1:1 aus `Layout.tsx:106-159` bzw. `:162-208`, mit diesen zwei Korrekturen im Datenschutz:

1. Im Abschnitt „Optionale KI-Auswertung" wird `OpenAI, L.L.C. (USA)` ersetzt durch:
   `Anthropic PBC (USA)`, und der Satz zur Auftragsverarbeitung entsprechend angepasst
   (`Anthropic verarbeitet die Daten als Auftragsverarbeiter und nutzt über die API
   übermittelte Inhalte nicht zum Training seiner Modelle; die Übermittlung ist durch
   EU-Standardvertragsklauseln abgesichert.`).
2. Ein Absatz „Zahlungsdienstleister und Absender" ergänzt, dass Stripe-Beleg und
   Kontoauszug den Namen `${UMBRELLA_BRAND}` tragen.

Abschluss der Datei:

```ts
export const LEGAL_DOCUMENTS: LegalDocument[] = [
  {
    slug: 'impressum',
    title: 'Impressum',
    metaDescription:
      'Impressum von Nebenkosten-Ninja: Anbieterkennzeichnung nach § 5 DDG, Kontakt und Umsatzsteuerangabe.',
    bodyHtml: IMPRESSUM,
  },
  {
    slug: 'datenschutz',
    title: 'Datenschutzerklärung',
    metaDescription:
      'Datenschutzerklärung von Nebenkosten-Ninja: Welche Daten verarbeitet werden, wo die Prüfung stattfindet und welche Rechte Sie haben.',
    bodyHtml: DATENSCHUTZ,
  },
  {
    slug: 'agb',
    title: 'Allgemeine Geschäftsbedingungen',
    metaDescription:
      'AGB von Nebenkosten-Ninja: Leistungsbeschreibung des Schnell-Checks und des Komplett-Reports, Preise, Widerrufsrecht und Haftung.',
    bodyHtml: AGB,
  },
  {
    slug: 'widerruf',
    title: 'Widerrufsbelehrung',
    metaDescription:
      'Widerrufsbelehrung und Muster-Widerrufsformular für den Komplett-Report von Nebenkosten-Ninja.',
    bodyHtml: WIDERRUF,
  },
];

export function legalDocument(slug: LegalSlug): LegalDocument {
  const doc = LEGAL_DOCUMENTS.find((d) => d.slug === slug);
  if (!doc) throw new Error(`Unbekanntes Rechtsdokument: ${slug}`);
  return doc;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/legal/__tests__/documents.test.ts`
Expected: PASS (alle Tests außer denen, die `widerruf`-Inhalt prüfen — dieser Slug hat noch einen Platzhaltertext; der Längentest `> 200` muss deshalb schon in diesem Schritt durch echten Text erfüllt sein oder Task 2 wird vorgezogen. Empfehlung: Task 2 direkt anschließen und erst danach committen.)

- [ ] **Step 5: Commit**

```bash
git add src/legal/documents.ts src/legal/__tests__/documents.test.ts
git commit -m "refactor(legal): rechtstexte als datenmodul statt jsx-akkordeon"
```

---

### Task 2: Widerrufsbelehrung schreiben und mit den AGB abgleichen

**Files:**
- Modify: `src/legal/documents.ts` (Konstante `WIDERRUF`, AGB § 5)
- Modify: `src/legal/__tests__/documents.test.ts`
- Modify: `docs/stripe-go-live.md:82-85`

**Interfaces:**
- Consumes: `LegalDocument` aus Task 1.
- Produces: keine neuen Signaturen.

**Hintergrund:** Es gibt heute keine Widerrufsbelehrung — nur die Verzichtsklausel AGB § 5 (`Layout.tsx:188-194`) und den Checkout-Hinweis (`api/_lib/core.ts:130-136`). Gleichzeitig führt `docs/stripe-go-live.md:82-85` weiter eine 14-Tage-Geld-zurück-Zusage, die Commit `42ddc26` aus der Oberfläche entfernt hat. Diese drei Stellen müssen dieselbe Aussage treffen.

- [ ] **Step 1: Write the failing test**

Ergänze in `src/legal/__tests__/documents.test.ts`:

```ts
describe('Widerrufsbelehrung', () => {
  it('enthält Belehrung und Muster-Widerrufsformular', () => {
    const widerruf = legalDocument('widerruf');
    expect(widerruf.bodyHtml).toContain('Widerrufsrecht');
    expect(widerruf.bodyHtml).toContain('vierzehn Tagen');
    expect(widerruf.bodyHtml).toContain('Muster-Widerrufsformular');
    expect(widerruf.bodyHtml).toContain('Enver Cetin');
    expect(widerruf.bodyHtml).toContain('kontakt@nebenkosten-ninja.de');
  });

  it('erklärt das vorzeitige Erlöschen bei digitalen Inhalten', () => {
    expect(legalDocument('widerruf').bodyHtml).toContain('§ 356 Abs. 5 BGB');
  });

  it('verspricht keine Geld-zurück-Garantie, die aus der App entfernt wurde', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      expect(doc.bodyHtml).not.toMatch(/Geld-zurück-Garantie|14 Tage Geld zurück/i);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/legal/__tests__/documents.test.ts -t Widerrufsbelehrung`
Expected: FAIL — `expected '' to contain 'Muster-Widerrufsformular'`.

- [ ] **Step 3: Write the Widerrufsbelehrung**

In `src/legal/documents.ts`:

```ts
const WIDERRUF = `
<h2>Widerrufsrecht für Verbraucher</h2>
<p>
  Verbraucher haben ein vierzehntägiges Widerrufsrecht. Verbraucher ist jede natürliche
  Person, die ein Rechtsgeschäft zu Zwecken abschließt, die überwiegend weder ihrer
  gewerblichen noch ihrer selbständigen beruflichen Tätigkeit zugerechnet werden können.
</p>
<h3>Widerrufsbelehrung</h3>
<p>
  Sie haben das Recht, binnen vierzehn Tagen ohne Angabe von Gründen diesen Vertrag zu
  widerrufen. Die Widerrufsfrist beträgt vierzehn Tage ab dem Tag des Vertragsschlusses.
</p>
<p>
  Um Ihr Widerrufsrecht auszuüben, müssen Sie uns
</p>
<p>
  Enver Cetin (${UMBRELLA_BRAND})<br />
  Lärchenstraße 20C<br />
  84435 Lengdorf<br />
  Deutschland<br />
  E-Mail: <a href="mailto:kontakt@nebenkosten-ninja.de">kontakt@nebenkosten-ninja.de</a>
</p>
<p>
  mittels einer eindeutigen Erklärung (z. B. ein mit der Post versandter Brief oder eine
  E-Mail) über Ihren Entschluss, diesen Vertrag zu widerrufen, informieren. Sie können
  dafür das beigefügte Muster-Widerrufsformular verwenden, das jedoch nicht vorgeschrieben
  ist. Zur Wahrung der Widerrufsfrist reicht es aus, dass Sie die Mitteilung über die
  Ausübung des Widerrufsrechts vor Ablauf der Widerrufsfrist absenden.
</p>
<h3>Folgen des Widerrufs</h3>
<p>
  Wenn Sie diesen Vertrag widerrufen, haben wir Ihnen alle Zahlungen, die wir von Ihnen
  erhalten haben, unverzüglich und spätestens binnen vierzehn Tagen ab dem Tag
  zurückzuzahlen, an dem die Mitteilung über Ihren Widerruf dieses Vertrags bei uns
  eingegangen ist. Für diese Rückzahlung verwenden wir dasselbe Zahlungsmittel, das Sie bei
  der ursprünglichen Transaktion eingesetzt haben, es sei denn, mit Ihnen wurde
  ausdrücklich etwas anderes vereinbart; in keinem Fall werden Ihnen wegen dieser
  Rückzahlung Entgelte berechnet.
</p>
<h3>Vorzeitiges Erlöschen des Widerrufsrechts</h3>
<p>
  Der Komplett-Report ist ein digitaler Inhalt, der nicht auf einem körperlichen
  Datenträger geliefert wird. Ihr Widerrufsrecht erlischt vorzeitig, wenn wir mit der
  Ausführung des Vertrags begonnen haben, nachdem Sie ausdrücklich zugestimmt haben, dass
  wir vor Ablauf der Widerrufsfrist mit der Ausführung beginnen, und Sie Ihre Kenntnis
  davon bestätigt haben, dass Sie durch Ihre Zustimmung mit Beginn der Ausführung Ihr
  Widerrufsrecht verlieren (§ 356 Abs. 5 BGB). Diese Zustimmung holen wir vor jedem Kauf
  im Stripe-Checkout ausdrücklich ein; der Komplett-Report wird unmittelbar nach der
  Zahlungsbestätigung freigeschaltet.
</p>
<h3>Muster-Widerrufsformular</h3>
<p>
  Wenn Sie den Vertrag widerrufen wollen, füllen Sie bitte dieses Formular aus und senden
  Sie es zurück.
</p>
<blockquote>
  <p>
    An Enver Cetin (${UMBRELLA_BRAND}), Lärchenstraße 20C, 84435 Lengdorf,
    kontakt@nebenkosten-ninja.de:
  </p>
  <p>
    Hiermit widerrufe(n) ich/wir (*) den von mir/uns (*) abgeschlossenen Vertrag über den
    Kauf der folgenden Waren (*) / die Erbringung der folgenden Dienstleistung (*)
  </p>
  <p>
    Bestellt am (*) / erhalten am (*)<br />
    Name des/der Verbraucher(s)<br />
    Anschrift des/der Verbraucher(s)<br />
    Unterschrift des/der Verbraucher(s) (nur bei Mitteilung auf Papier)<br />
    Datum
  </p>
  <p>(*) Unzutreffendes streichen.</p>
</blockquote>
`.trim();
```

Zusätzlich in `AGB` § 5 den Satz `Diese Zustimmung holen wir vor jedem Kauf im Stripe-Checkout ausdrücklich ein.` ergänzen um `Die vollständige Widerrufsbelehrung samt Muster-Widerrufsformular finden Sie unter <a href="/widerruf">Widerrufsbelehrung</a>.`

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/legal/__tests__/documents.test.ts`
Expected: PASS (alle Tests).

- [ ] **Step 5: Runbook mit der Realität abgleichen**

In `docs/stripe-go-live.md` den Abschnitt bei Zeile 82-85 ersetzen. Die Zusage „14-Tage-Geld-zurück" existiert seit `42ddc26` nicht mehr in der Oberfläche und darf im Runbook nicht als Absicherung geführt werden. Neuer Text:

```markdown
### Bezahlt, aber nicht freigeschaltet

Es gibt keinen Webhook. Wenn eine Zahlung durchgeht, die Freischaltung aber nicht
ankommt (Browser geschlossen, localStorage verloren, Gerätewechsel), ist der einzige
Beleg der Kundin die Stripe-Zahlungsbestätigung per E-Mail.

Vorgehen: Zahlung im Stripe-Dashboard anhand von Betrag und Zeitpunkt verifizieren,
dann per Kulanz erstatten (Stripe → Payment → Refund). Es gibt **keine** beworbene
Geld-zurück-Garantie — die Zusage wurde mit Commit `42ddc26` aus der Oberfläche
entfernt. Kulanz bleibt Einzelfallentscheidung und wird nirgends als Anspruch
dargestellt.
```

- [ ] **Step 6: Commit**

```bash
git add src/legal/documents.ts src/legal/__tests__/documents.test.ts docs/stripe-go-live.md
git commit -m "feat(legal): widerrufsbelehrung und muster-widerrufsformular ergänzen"
```

---

### Task 3: Statische Rechtsseiten generieren

**Files:**
- Modify: `scripts/generate-kostenarten.mjs`
- Create: `scripts/__tests__/legalPages.test.ts`

**Interfaces:**
- Consumes: `LEGAL_DOCUMENTS` aus `src/legal/documents.ts`.
- Produces: `public/impressum.html`, `public/datenschutz.html`, `public/agb.html`, `public/widerruf.html`; vier zusätzliche `<url>`-Einträge in `public/sitemap.xml`.

**Hintergrund:** `renderHub` (`scripts/generate-kostenarten.mjs:222`) schneidet die Template-Hülle bereits an `<main>` auf. Dasselbe Verfahren wird für die Rechtsseiten genutzt — sie brauchen weder CTA-Band noch FAQ noch Lesezeit.

- [ ] **Step 1: Write the failing test**

`scripts/__tests__/legalPages.test.ts`:

```ts
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS } from '../../src/legal/documents';

const ROOT = join(import.meta.dirname, '..', '..');

describe('generierte Rechtsseiten', () => {
  it('erzeugt für jedes Dokument eine HTML-Datei', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      const file = join(ROOT, 'public', `${doc.slug}.html`);
      expect(existsSync(file), `${doc.slug}.html fehlt — npm run generate:seo ausführen`).toBe(true);
    }
  });

  it('liefert Volltext, eigenen Titel und eigenes Canonical ohne JavaScript', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      const html = readFileSync(join(ROOT, 'public', `${doc.slug}.html`), 'utf8');
      expect(html).toContain(`<title>${doc.title} | Nebenkosten-Ninja</title>`);
      expect(html).toContain(`<link rel="canonical" href="https://nebenkosten-ninja.de/${doc.slug}" />`);
      expect(html).toContain(doc.bodyHtml.slice(0, 60));
      expect(html).not.toMatch(/\{\{[A-Z_]+\}\}/);
    }
  });

  it('nimmt alle vier Seiten in die Sitemap auf', () => {
    const sitemap = readFileSync(join(ROOT, 'public', 'sitemap.xml'), 'utf8');
    for (const doc of LEGAL_DOCUMENTS) {
      expect(sitemap).toContain(`<loc>https://nebenkosten-ninja.de/${doc.slug}</loc>`);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run scripts/__tests__/legalPages.test.ts`
Expected: FAIL — `impressum.html fehlt — npm run generate:seo ausführen`.

- [ ] **Step 3: Generator erweitern**

In `scripts/generate-kostenarten.mjs` nach dem Import von `KOSTENARTEN` (Zeile 21) ergänzen:

```js
import { LEGAL_DOCUMENTS } from '../src/legal/documents.ts';
```

Nach `renderHub` (nach Zeile ~299) einfügen:

```js
/**
 * Rechtsseiten (/impressum, /datenschutz, /agb, /widerruf): dieselbe Hülle wie der
 * Ratgeber-Hub, aber ohne CTA-Band, FAQ und Lesezeit. Sie müssen ohne JavaScript
 * lesbar sein — § 5 DDG verlangt "leicht erkennbar und unmittelbar erreichbar".
 */
function renderLegalPage(doc, { updated }) {
  const url = `${BASE_URL}/${doc.slug}`;
  const shellTop = template.slice(0, template.indexOf('<main>'));
  const shellBottom = template.slice(template.indexOf('</main>') + '</main>'.length);

  const jsonldBlocks = jsonldScript({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: doc.title,
    description: doc.metaDescription,
    inLanguage: 'de-DE',
    url,
    publisher: ORG,
  });

  const main = `<main>
    <h1 class="hero">${esc(doc.title)}</h1>
    <p class="updated">Zuletzt aktualisiert: ${updated}</p>
    <article>
      ${doc.bodyHtml}
    </article>
  </main>`;

  const head = shellTop
    .replaceAll('{{URL}}', url)
    .replaceAll('{{TITLE}}', esc(doc.title))
    .replaceAll('{{META_DESCRIPTION}}', esc(doc.metaDescription))
    .replace('{{JSONLD_BLOCKS}}', jsonldBlocks);

  return `${head}${main}${shellBottom}`;
}
```

Im Hauptteil nach dem Hub-Block (nach Zeile ~366) einfügen:

```js
// Rechtsseiten: eigene Dateien direkt unter public/, gehasht wie der Hub.
for (const doc of LEGAL_DOCUMENTS) {
  const draft = renderLegalPage(doc, { updated: 'SENTINEL' });
  const hash = sha256(normalizedMainText(draft));
  const entry = gateEntry(prevStore, doc.slug, hash, carriedDatePublished(doc.slug, prevStore[doc.slug]));
  entries[doc.slug] = entry;
  const html = renderLegalPage(doc, { updated: formatDateDe(entry.lastmod) });
  const leftover = html.match(/\{\{[A-Z_]+\}\}/);
  if (leftover) throw new Error(`Unfilled placeholder ${leftover[0]} in ${doc.slug}`);
  writeFileSync(join(ROOT, 'public', `${doc.slug}.html`), html);
}
```

In `renderSitemap` (Zeile 301) nach den `KOSTENARTEN`-Einträgen ergänzen:

```js
    ...LEGAL_DOCUMENTS.map((doc) => ({
      loc: `${BASE_URL}/${doc.slug}`, prio: '0.3', freq: 'yearly',
      lastmod: entries[doc.slug].lastmod,
    })),
```

Die Abschluss-Meldung (`console.log`, Zeile ~383) um `+ ${LEGAL_DOCUMENTS.length} Rechtsseiten` ergänzen.

- [ ] **Step 4: Generieren und Test laufen lassen**

Run: `npm run generate:seo && npx vitest run scripts/__tests__/legalPages.test.ts`
Expected: PASS. Die Konsole meldet vier zusätzliche Seiten.

- [ ] **Step 5: Ohne JavaScript gegenprüfen**

Run: `npm run build && npx serve dist -l 4173` (oder `npm run preview`), dann in einem zweiten Terminal:
`curl -s http://localhost:4173/impressum.html | grep -c "Lärchenstraße"`
Expected: `1` oder mehr — der Text steht im ausgelieferten HTML, nicht im JS-Bundle.

- [ ] **Step 6: Commit**

```bash
git add scripts/generate-kostenarten.mjs scripts/__tests__/legalPages.test.ts public/impressum.html public/datenschutz.html public/agb.html public/widerruf.html public/sitemap.xml scripts/.content-hashes.json
git commit -m "feat(legal): impressum, datenschutz, agb und widerruf als statische seiten"
```

---

### Task 4: Rechtslinks in den Footer aller Ratgeber-Seiten

**Files:**
- Modify: `docs/seo/template.html:213`
- Modify: `scripts/verify-ratgeber-parity.mjs` (nur falls die Prüfung auf Footer-Inhalt anschlägt)
- Test: `scripts/__tests__/legalPages.test.ts` (erweitern)

**Interfaces:**
- Consumes: die in Task 3 erzeugten URLs.
- Produces: nichts Neues.

**Hintergrund:** Die 21 generierten Ratgeber-Seiten und der Hub haben heute **keinen** Impressum-Link (`public/ratgeber/heizkosten.html:323-332`). Die Impressumspflicht gilt pro Seite. Da alle Seiten aus `docs/seo/template.html` entstehen, genügt eine Änderung plus Neugenerierung.

- [ ] **Step 1: Write the failing test**

Ergänze in `scripts/__tests__/legalPages.test.ts`:

```ts
import { readdirSync } from 'node:fs';

describe('Footer-Pflichtlinks', () => {
  const ratgeberDir = join(ROOT, 'public', 'ratgeber');
  const pages = readdirSync(ratgeberDir).filter((f) => f.endsWith('.html'));

  it('findet die generierten Ratgeber-Seiten', () => {
    expect(pages.length).toBeGreaterThanOrEqual(21);
  });

  it('verlinkt auf jeder Ratgeber-Seite Impressum, Datenschutz, AGB und Widerruf', () => {
    for (const page of pages) {
      const html = readFileSync(join(ratgeberDir, page), 'utf8');
      for (const doc of LEGAL_DOCUMENTS) {
        expect(html, `${page} verlinkt /${doc.slug} nicht`).toContain(`href="/${doc.slug}"`);
      }
    }
  });

  it('verlinkt die Rechtsseiten auch untereinander', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      const html = readFileSync(join(ROOT, 'public', `${doc.slug}.html`), 'utf8');
      expect(html).toContain('href="/impressum"');
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run scripts/__tests__/legalPages.test.ts -t Footer-Pflichtlinks`
Expected: FAIL — `heizkosten.html verlinkt /impressum nicht`.

- [ ] **Step 3: Template-Footer ergänzen**

In `docs/seo/template.html` nach Zeile 213 (`<p class="foot-links">Datengrundlage: …</p>`) einfügen:

```html
      <p class="foot-links"><a href="/impressum">Impressum</a> · <a href="/datenschutz">Datenschutz</a> · <a href="/agb">AGB</a> · <a href="/widerruf">Widerrufsbelehrung</a></p>
```

- [ ] **Step 4: Regenerieren und Test laufen lassen**

Run: `npm run generate:seo && npx vitest run scripts/__tests__/legalPages.test.ts`
Expected: PASS. Achtung: Die Footer-Änderung ändert den Seiten-Hash **nicht**, weil `normalizedMainText` nur den `<main>`-Block hasht — die `lastmod`-Daten bleiben also korrekterweise stehen.

- [ ] **Step 5: Parität prüfen**

Run: `npm run seo:verify`
Expected: PASS. Falls das Skript den Footer mitvergleicht und anschlägt: `npm run seo:snapshot` neu aufnehmen und die Änderung im Commit erwähnen.

- [ ] **Step 6: Commit**

```bash
git add docs/seo/template.html public/ratgeber public/impressum.html public/datenschutz.html public/agb.html public/widerruf.html
git commit -m "fix(legal): rechtslinks im footer aller ratgeber-seiten ergänzen"
```

---

### Task 5: Footer der App auf Links umstellen

**Files:**
- Modify: `src/components/Layout.tsx` (entfernt `LegalSection` und die Zeilen 81-210)

**Interfaces:**
- Consumes: die statischen Seiten aus Task 3.
- Produces: nichts Neues. `Layout` behält die Signatur `({ children }: { children: React.ReactNode })`.

- [ ] **Step 1: Akkordeons durch Links ersetzen**

In `src/components/Layout.tsx`: die Funktion `LegalSection` (Zeilen 12-21) und der gesamte `<div className="flex flex-wrap gap-x-6 gap-y-1">`-Block mit den drei `LegalSection`-Elementen (Zeilen 81-210) entfallen. An dessen Stelle:

```tsx
const LEGAL_LINKS = [
  { href: '/impressum', label: 'Impressum' },
  { href: '/datenschutz', label: 'Datenschutz' },
  { href: '/agb', label: 'AGB' },
  { href: '/widerruf', label: 'Widerrufsbelehrung' },
];
```

(oben neben `RATGEBER_LINKS`, Zeile 23) und im Footer:

```tsx
            <p className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.08em]">
              {LEGAL_LINKS.map(link => (
                <a
                  key={link.href}
                  className="text-ink-faint hover:text-ink transition-colors duration-150"
                  href={link.href}
                >
                  {link.label}
                </a>
              ))}
            </p>
```

Echte `<a href>`-Navigation, kein `pushState`: Das gibt Crawlern einen Linkgraphen, braucht keinen Nav-Callback durch `Layout` und lädt die statische Seite direkt. Der Weg zurück ist der Wordmark-Link im Header (`Layout.tsx:36`), der bereits auf `/` zeigt.

- [ ] **Step 2: Typprüfung und Tests**

Run: `npm run build && npm test && npm run lint`
Expected: Build grün, alle Tests grün, keine Lint-Fehler. `de` bleibt importiert (`de.app.subtitle`, `de.app.disclaimer` werden weiter genutzt).

- [ ] **Step 3: Manuell gegenprüfen**

Run: `npm run dev`, dann `http://localhost:5173` öffnen, im Footer „Impressum" klicken.
Expected: Die statische Seite erscheint mit vollem Text; der Zurück-Link im Header führt zur App.

- [ ] **Step 4: Commit**

```bash
git add src/components/Layout.tsx
git commit -m "refactor(layout): footer verlinkt rechtsseiten statt sie auszuklappen"
```

---

### Task 6: Stripe-Checkout-Identität

**Files:**
- Modify: `api/_lib/core.ts` (Session-Erstellung)
- Modify: `api/_lib/__tests__/core.test.ts`

**Interfaces:**
- Consumes: nichts.
- Produces: die Checkout-Session enthält zusätzlich `branding_settings: { display_name: 'Nebenkosten-Ninja' }`.

**Hintergrund:** `branding_settings.display_name` ist auf `SessionCreateParams` verfügbar (SDK 22.2.0, `node_modules/stripe/esm/resources/Checkout/Sessions.d.ts:2078`). Es ändert **nur** die Kopfzeile der Checkout-Seite. Beleg-E-Mail und Kontoauszug kommen aus Account-Name und Descriptor-Prefix — beides Dashboard-Einstellungen, siehe Task 7.

- [ ] **Step 1: Write the failing test**

Ergänze in `api/_lib/__tests__/core.test.ts` (bestehende Mock-Struktur der Datei übernehmen — der Test prüft die an `stripe.checkout.sessions.create` übergebenen Parameter):

```ts
it('sendet den Produktnamen als Checkout-Branding', async () => {
  const create = vi.fn().mockResolvedValue({ id: 'cs_test_1', url: 'https://checkout.stripe.com/x' });
  const params = await captureSessionParams(create);
  expect(params.branding_settings).toEqual({ display_name: 'Nebenkosten-Ninja' });
});

it('markiert die Session weiterhin als Nebenkosten-Ninja-Umsatz', async () => {
  const create = vi.fn().mockResolvedValue({ id: 'cs_test_1', url: 'https://checkout.stripe.com/x' });
  const params = await captureSessionParams(create);
  expect(params.metadata?.product).toBe('nebenkosten-ninja');
});
```

`captureSessionParams` ist ein lokaler Helfer in derselben Testdatei, der den Stripe-Client mockt, die Checkout-Funktion aufruft und `create.mock.calls[0][0]` zurückgibt. Falls die Datei bereits einen solchen Helfer hat, diesen verwenden statt einen zweiten anzulegen.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run api/_lib/__tests__/core.test.ts`
Expected: FAIL — `expected undefined to equal { display_name: 'Nebenkosten-Ninja' }`.

- [ ] **Step 3: Parameter ergänzen**

In `api/_lib/core.ts` bei der Session-Erstellung ergänzen:

```ts
    // Setzt nur die Kopfzeile der Checkout-Seite. Beleg-E-Mail und Kontoauszug
    // tragen den Account-Namen bzw. den Descriptor-Prefix — beides Dashboard,
    // siehe docs/stripe-go-live.md.
    branding_settings: { display_name: 'Nebenkosten-Ninja' },
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run api/_lib/__tests__/core.test.ts && npm run build`
Expected: PASS, Build grün.

- [ ] **Step 5: Demo-Kauf lokal durchspielen**

Run: `npm run dev`, eine Prüfung durchführen, auf der Paywall „Report freischalten" klicken.
Expected: Der Demo-Modus (ohne `STRIPE_SECRET_KEY`) schaltet weiterhin frei — der neue Parameter darf den Demo-Pfad nicht berühren.

- [ ] **Step 6: Commit**

```bash
git add api/_lib/core.ts api/_lib/__tests__/core.test.ts
git commit -m "feat(stripe): produktnamen als checkout-branding setzen"
```

---

### Task 7: Runbook für die Dashboard-Schritte

**Files:**
- Modify: `docs/stripe-go-live.md:26-29` und `:50-52`

**Interfaces:**
- Consumes: nichts.
- Produces: nichts (reine Dokumentation).

**Hintergrund:** Descriptor-Prefix und Account-Name sind nicht per Code setzbar, und die Reihenfolge ist tragend: `api/_lib/core.ts:50-55` dokumentiert, dass Stripe Sessions **ablehnt**, wenn ein Suffix gesetzt ist, ohne dass im Dashboard ein Prefix existiert. Falsch herum ausgerollt bedeutet das 100 % Checkout-Ausfall.

- [ ] **Step 1: Abschnitt schreiben**

In `docs/stripe-go-live.md` den Descriptor-Abschnitt ersetzen durch:

```markdown
## Absender-Identität (Dachmarke)

Ziel: Checkout-Seite, Beleg-E-Mail und Kontoauszug nennen denselben Absender.

| Sichtbar wo | Quelle | Wert |
|---|---|---|
| Kopfzeile Checkout | Code, `branding_settings.display_name` | Nebenkosten-Ninja |
| Beleg- und Erstattungs-E-Mail | Dashboard → Einstellungen → Geschäftsdaten → öffentlicher Name | Klartext |
| Kontoauszug | Dashboard-Prefix + `STRIPE_STATEMENT_SUFFIX` | `KLARTEXT* NKNINJA` |

Zeichenrechnung: Stripe deckelt Prefix + Suffix bei 22 Zeichen, der eigene Sanitizer
(`api/_lib/core.ts:56-61`) kürzt das Suffix zusätzlich auf 10. `KLARTEXT` (8) + `* `
+ `NKNINJA` (7) = 17 Zeichen. Ein längeres Suffix wird **still** abgeschnitten.

### Reihenfolge (nicht vertauschen)

1. Dashboard → Einstellungen → Geschäftsdaten → öffentlichen Namen auf `Klartext` setzen.
2. Dashboard → Einstellungen → Zahlungen → Kontoauszug → Prefix `KLARTEXT` setzen und
   speichern. Stripe verlangt hier eine Freigabe; erst wenn der Prefix aktiv ist, weiter.
3. Erst danach: `vercel env add STRIPE_STATEMENT_SUFFIX` mit dem Wert `NKNINJA`
   (Environment: Production) und neu deployen.
4. Testkauf mit echter Karte über 9,90 €, dann Kontoauszug und Beleg-E-Mail prüfen.

**Warum die Reihenfolge zählt:** Ein gesetztes Suffix ohne Dashboard-Prefix lässt Stripe
die Checkout-Session ablehnen (`api/_lib/core.ts:50-55`) — also jeder Kauf schlägt fehl.

### Rollback

`vercel env rm STRIPE_STATEMENT_SUFFIX` und neu deployen. Der Checkout funktioniert
sofort wieder; der Kontoauszug zeigt dann nur den Dashboard-Prefix.

### Offen

Der Name „Klartext" steht bis zur DPMA-Recherche (Klassen 42 und 45) unter Vorbehalt.
Im Code existiert er an genau einer Stelle: `UMBRELLA_BRAND` in `src/legal/documents.ts`.
```

- [ ] **Step 2: Gegenlesen**

Prüfen, dass keine andere Stelle im Runbook noch einen abweichenden Descriptor oder die
entfernte Geld-zurück-Garantie nennt:

Run: `grep -n "VERTRAGSKLAR\|Geld-zurück\|statement" docs/stripe-go-live.md`
Expected: Nur noch Treffer, die zur neuen Darstellung passen.

- [ ] **Step 3: Commit**

```bash
git add docs/stripe-go-live.md
git commit -m "docs(stripe): dachmarke, descriptor-grenzen und deploy-reihenfolge"
```

---

### Task 8: Gesamtabnahme

**Files:** keine Änderung — reine Verifikation.

- [ ] **Step 1: Volle Testsuite**

Run: `npm test`
Expected: Alle Tests grün, inklusive der neuen Suiten `src/legal/__tests__/documents.test.ts` und `scripts/__tests__/legalPages.test.ts`.

- [ ] **Step 2: Build und Lint**

Run: `npm run build && npm run lint`
Expected: Beides grün.

- [ ] **Step 3: Statische Auslieferung prüfen**

Run: `npm run build && npm run preview`, dann in einem zweiten Terminal:

```bash
for p in impressum datenschutz agb widerruf; do
  echo "--- /$p"
  curl -s "http://localhost:4173/$p.html" | grep -o "<title>[^<]*</title>"
done
```

Expected: Vier verschiedene Titel, keiner davon der Startseiten-Titel.

- [ ] **Step 4: Sitemap prüfen**

Run: `grep -c "<url>" public/sitemap.xml`
Expected: 4 mehr als vorher (vorher 21+2 Einträge laut `renderSitemap`).

- [ ] **Step 5: Ergebnis festhalten**

Ergänze in `tasks/todo.md` einen Review-Abschnitt: was gebaut wurde, was lokal verifiziert
ist, und die offenen Punkte (DPMA-Recherche, Dashboard-Schritte, Deploy).
