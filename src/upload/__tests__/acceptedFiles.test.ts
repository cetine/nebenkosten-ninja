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
