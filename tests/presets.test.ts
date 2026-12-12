import { describe, expect, it } from 'vitest';
import {
  buildBookmarkExcerpt,
  computeCalibratedBaseWpm,
  getActivePresetId,
  getSpeedPresets,
} from '../src/core/presets';
import { tokenizeSections } from '../src/core/tokenizer';

describe('Speed presets, calibration, and bookmarks', () => {
  it('computes personalized presets around default or calibrated base WPM', () => {
    const defaultPresets = getSpeedPresets(null);
    expect(defaultPresets.map((p) => p.id)).toEqual(['slow', 'comfort', 'fast', 'turbo']);
    expect(defaultPresets.find((p) => p.id === 'comfort')?.wpm).toBe(300);

    const calibrated = getSpeedPresets(400);
    expect(calibrated.map((p) => p.wpm)).toEqual([300, 400, 500, 620]);
  });

  it('compensates for reaction overshoot and calculates sustainable comfort WPM', () => {
    // Stop at 405 WPM (climbed 225 from 180) -> overshoot rollback 36 -> limit ~370 -> comfort ~310
    expect(computeCalibratedBaseWpm(405)).toBe(310);
    // Stop early at 180 WPM -> no overshoot penalty -> comfort 150
    expect(computeCalibratedBaseWpm(180)).toBe(150);
    // High stop speed clamped safely to upper bound
    expect(computeCalibratedBaseWpm(1100)).toBe(750);
  });

  it('identifies active speed preset within tolerance', () => {
    expect(getActivePresetId(400, 400)).toBe('comfort');
    expect(getActivePresetId(500, 400)).toBe('fast');
    expect(getActivePresetId(355, 400)).toBeNull();
  });

  it('builds a clean context excerpt around bookmarked words', () => {
    const { tokens } = tokenizeSections([
      {
        paragraphs: [
          'Один два три четыре пять шесть семь восемь девять десять одиннадцать двенадцать тринадцать четырнадцать.',
        ],
      },
    ]);
    const excerpt = buildBookmarkExcerpt(tokens, 5);
    expect(excerpt).toContain('шесть');
    expect(excerpt.startsWith('…')).toBe(true);
    expect(excerpt.endsWith('…')).toBe(true);
  });
});
