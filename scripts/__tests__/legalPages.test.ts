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
