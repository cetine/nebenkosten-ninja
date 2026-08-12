import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS } from '../../src/legal/documents';
import { KOSTENARTEN } from '../kostenarten-data';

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
      expect(html).toContain(`<title>${doc.title} | Nebenkosten Ninja</title>`);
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

/**
 * Die Fehlerquote „jede zweite Abrechnung" war einmal an 15 Stellen dem Deutschen Mieterbund
 * zugeschrieben. Beim DMB ist sie nicht auffindbar; die 53 %, die dort stehen, sind der Anteil
 * der Bevölkerung, die zur Miete wohnt. Belegbar ist die Aussage über eine Finanztip-Recherche
 * bei mehreren Mietervereinen (12/2025).
 *
 * Die Korrektur wurde zunächst nur in der App gemacht, während JSON-LD, llms.txt und fünf
 * Ratgeber-Seiten weiter den DMB nannten — auf Seiten, deren eigener Footer sagt, dass keine
 * Verbindung zum DMB besteht. Eine Blickfang-Aussage mit falscher Quellenzuschreibung ist ein
 * Abmahnanlass nach § 5 UWG, deshalb steht sie hier unter Regressionsschutz.
 */
describe('Quellenangabe der Fehlerquote', () => {
  const dateien = [
    ...readdirSync(join(ROOT, 'public', 'ratgeber')).filter((f) => f.endsWith('.html'))
      .map((f) => join('public', 'ratgeber', f)),
    join('public', 'llms.txt'),
    'index.html',
  ];

  it('schreibt die Fehlerquote nirgends dem Deutschen Mieterbund zu', () => {
    // Der DMB darf weiterhin als Quelle des Betriebskostenspiegels genannt werden — nur nicht
    // im selben Satz wie die Fehlerquote. Geprüft wird deshalb die Nachbarschaft, nicht das Wort.
    const muster = /(Mieterbund[^.]{0,120}(fehlerhaft|Fehlerquote)|(fehlerhaft|Fehlerquote)[^.]{0,120}Mieterbund)/i;
    for (const rel of dateien) {
      const text = readFileSync(join(ROOT, rel), 'utf8');
      const treffer = text.match(muster);
      expect(treffer?.[0], `${rel} schreibt die Fehlerquote dem Deutschen Mieterbund zu`).toBeUndefined();
    }
  });

  it('nennt nur eine einzige Spanne für den typischen strittigen Betrag', () => {
    const verboten = ['200 bis 500', '200–500', '200-500 €'];
    for (const rel of dateien) {
      const text = readFileSync(join(ROOT, rel), 'utf8');
      for (const spanne of verboten) {
        expect(text.includes(spanne), `${rel} nennt die abweichende Spanne „${spanne}"`).toBe(false);
      }
    }
  });
});

/**
 * Die generierten Kostenarten-Seiten setzten Listeneinträge per charAt(0).toLowerCase() in
 * einen Satz und erzeugten so „zum Beispiel brennstoffkosten" und „Sind Ihre Grundsteuer zu
 * hoch?" — auf 15 Seiten, jeweils sichtbar und im FAQPage-JSON-LD. Ein Fehler nach erkennbarem
 * Schema über 15 URLs ist genau das Signal, das bei einer Scaled-Content-Bewertung zählt.
 */
describe('Grammatik der generierten Seiten', () => {
  const ratgeberDir = join(ROOT, 'public', 'ratgeber');
  const pages = readdirSync(ratgeberDir).filter((f) => f.endsWith('.html'));

  it('übernimmt Listeneinträge wortgetreu in die FAQ statt sie kleinzuschreiben', () => {
    // Direkt gegen die Quelldaten geprüft: Eine breite Regex auf "zum Beispiel <klein>" wäre
    // falsch positiv, weil "zum Beispiel über 18 Monate" korrektes Deutsch ist. Der Bug war
    // spezifisch das Kleinschreiben eines Substantivs aus umlagefaehig[] / nichtUmlagefaehig[].
    for (const k of KOSTENARTEN) {
      const html = readFileSync(join(ratgeberDir, `${k.slug}.html`), 'utf8');
      expect(html, `${k.slug}: erster umlagefähiger Eintrag nicht wortgetreu in der FAQ`)
        .toContain(`Dazu zählt zum Beispiel: ${k.umlagefaehig[0]}`);
      expect(html, `${k.slug}: erster nicht umlagefähiger Eintrag nicht wortgetreu in der FAQ`)
        .toContain(`Nicht umlagefähig ist dagegen unter anderem: ${k.nichtUmlagefaehig[0]}`);
    }
  });

  it('siezt auf keiner Ratgeber-Seite mehr im CTA', () => {
    for (const page of pages) {
      const html = readFileSync(join(ratgeberDir, page), 'utf8');
      expect(html, `${page} siezt im CTA`).not.toContain('Prüfung läuft in Ihrem Browser');
      expect(html, `${page} siezt im CTA-Titel`).not.toMatch(/Sind Ihre .{0,40} zu hoch\?/);
    }
  });
});
