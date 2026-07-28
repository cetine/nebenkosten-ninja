import { describe, expect, it } from 'vitest';
import { preferExisting } from '../preferExisting';

describe('preferExisting (BEFUND 9)', () => {
  it('keeps the existing value when one is already present', () => {
    expect(preferExisting('15.01.2026', '01.01.2026')).toBe('15.01.2026');
  });

  it('falls back to the extracted value when nothing exists yet', () => {
    expect(preferExisting('', '01.01.2026')).toBe('01.01.2026');
  });

  it('is empty when neither value is present', () => {
    expect(preferExisting('', '')).toBe('');
  });
});
