import { existsSync, readFileSync, readdirSync } from 'node:fs';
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
      expect(html).toContain(doc.bodyHtml);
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

  /** Abschluss-Review, Befund C1: dreimal fanden sich absolute, unqualifizierte Aussagen über
   *  Datenverarbeitung ("läuft vollständig/100 % im Browser", "(lokal im Browser)"), obwohl es
   *  drei Übertragungsfälle gibt (kostenlose KI-Texterkennung, kostenlose Bilderkennung,
   *  bezahlte Ausformulierung). Diese Zusicherung ist der einzige Regressionsschutz dagegen. */
  it('verwendet nirgends die abgelehnten absoluten Formulierungen zur Datenverarbeitung (Befund C1)', () => {
    const forbidden = ['100 % im browser', 'vollständig im browser', '(lokal im browser)'];
    for (const page of pages) {
      const html = readFileSync(join(ratgeberDir, page), 'utf8').toLowerCase();
      for (const phrase of forbidden) {
        expect(html, `${page} enthält die verbotene Formulierung „${phrase}"`).not.toContain(phrase);
      }
    }
  });
});
