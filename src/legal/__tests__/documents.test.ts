import { describe, expect, it } from 'vitest';
import { LEGAL_DOCUMENTS, legalDocument, PAYMENT_ACCOUNT_BRAND } from '../documents';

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

  it('nennt den Namen des Zahlungs-Accounts im Impressum', () => {
    expect(legalDocument('impressum').bodyHtml).toContain(PAYMENT_ACCOUNT_BRAND);
  });

  it('wirft bei unbekanntem Slug', () => {
    // @ts-expect-error absichtlich ungültiger Slug
    expect(() => legalDocument('gibtsnicht')).toThrow();
  });
});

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
    expect(legalDocument('widerruf').bodyHtml).toContain('§ 356 Abs. 6 BGB');
  });

  it('verspricht keine Geld-zurück-Garantie, die aus der App entfernt wurde', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      expect(doc.bodyHtml).not.toMatch(/Geld-zurück-Garantie|14 Tage Geld zurück/i);
    }
  });
});
