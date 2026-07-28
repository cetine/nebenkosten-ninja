import { describe, expect, it } from 'vitest';
import { fitsBudget, JPEG_QUALITY_STEPS, MAX_IMAGE_PAGES, MAX_TOTAL_IMAGE_BASE64_BYTES } from '../renderPages';

const page = (base64Bytes: number) => ({ dataUrl: 'data:image/jpeg;base64,AAAA', base64Bytes });

describe('Bildbudget', () => {
  it('erlaubt höchstens sechs Seiten', () => {
    expect(MAX_IMAGE_PAGES).toBe(6);
  });

  it('bleibt konservativ unter der Body-Grenze', () => {
    expect(MAX_TOTAL_IMAGE_BASE64_BYTES).toBeLessThanOrEqual(3_500_000);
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
