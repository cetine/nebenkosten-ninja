import { describe, it, expect } from 'vitest';
import { BENCHMARKS } from '../benchmarks';
import { KOSTENARTEN } from '../../../scripts/kostenarten-data';

/**
 * The SEO pages under /ratgeber/<kostenart> quote benchmark values.
 * This test pins them to the engine's benchmarks so the two can never drift.
 */
describe('kostenarten-data ↔ benchmarks sync', () => {
  it('covers every benchmark category exactly once', () => {
    const ids = KOSTENARTEN.map(k => k.id).sort();
    const benchmarkIds = BENCHMARKS.map(b => b.id).sort();
    expect(ids).toEqual(benchmarkIds);
  });

  it('matches avgPerSqm and legalRef of the engine benchmarks', () => {
    for (const k of KOSTENARTEN) {
      const b = BENCHMARKS.find(bm => bm.id === k.id);
      expect(b, `benchmark for ${k.id}`).toBeDefined();
      expect(k.avgPerSqm, `avgPerSqm of ${k.id}`).toBe(b!.avgPerSqm);
      expect(k.legalRef.replace(/\s/g, ''), `legalRef of ${k.id}`).toBe(b!.legalRef!.replace(/\s/g, ''));
    }
  });

  it('has unique slugs that do not collide with the pillar pages', () => {
    const pillars = [
      'nebenkostenabrechnung-pruefen', 'nebenkostenabrechnung-frist',
      'nicht-umlagefaehige-nebenkosten', 'nebenkosten-pro-qm', 'widerspruch-nebenkostenabrechnung',
    ];
    const slugs = KOSTENARTEN.map(k => k.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(pillars).not.toContain(slug);
  });

  it('provides substantive editorial content for every category', () => {
    for (const k of KOSTENARTEN) {
      expect(k.umlagefaehig.length, k.id).toBeGreaterThanOrEqual(1);
      expect(k.nichtUmlagefaehig.length, k.id).toBeGreaterThanOrEqual(2);
      expect(k.intro.length, k.id).toBeGreaterThan(80);
      expect(k.streitpunkte.length, k.id).toBeGreaterThan(120);
    }
  });
});
