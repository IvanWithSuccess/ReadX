import { describe, expect, it } from 'vitest';
import { computeCoreOrpIndex, computeFitWordScale, splitOrp } from '../src/core/orp';

describe('ORP calculation', () => {
  it('computes expected core indices across word lengths', () => {
    expect(computeCoreOrpIndex(1)).toBe(0);
    expect(computeCoreOrpIndex(2)).toBe(1);
    expect(computeCoreOrpIndex(5)).toBe(1);
    expect(computeCoreOrpIndex(6)).toBe(2);
    expect(computeCoreOrpIndex(9)).toBe(2);
    expect(computeCoreOrpIndex(10)).toBe(3);
    expect(computeCoreOrpIndex(14)).toBe(4);
  });

  it('handles Cyrillic words with leading and trailing punctuation', () => {
    const parts = splitOrp('«скорочтение»,');
    expect(parts.before + parts.pivot + parts.after).toBe('«скорочтение»,');
    // core "скорочтение" has 11 chars -> core index 3 ('р'), plus 1 leading char '«' -> index 4
    expect(parts.before).toBe('«ско');
    expect(parts.pivot).toBe('р');
    expect(parts.after).toBe('очтение»,');
  });

  it('handles multi-word chunks without landing pivot on a space', () => {
    const parts = splitOrp('the quick fox');
    expect(parts.pivot).not.toBe(' ');
    expect(parts.before + parts.pivot + parts.after).toBe('the quick fox');
  });

  it('handles empty strings safely', () => {
    expect(splitOrp('')).toEqual({ before: '', pivot: '', after: '', fullText: '' });
  });

  it('scales long words down on narrow mobile viewports while preserving full scale on desktop', () => {
    const longWord = splitOrp('проговаривания');
    const mobileScale = computeFitWordScale(longWord, 336, 44);
    const desktopScale = computeFitWordScale(longWord, 860, 54);
    expect(mobileScale).toBeLessThan(0.7);
    expect(mobileScale).toBeGreaterThanOrEqual(0.36);
    expect(desktopScale).toBe(1);
  });
});

