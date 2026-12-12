import { describe, expect, it } from 'vitest';
import { computeAmbientBreathHz, computeBeatStepIntervalMs } from '../src/audio/focus-beat';

describe('FocusBeatEngine word-locked timing', () => {
  it('matches beat step interval 1:1 with exact WPM text cadence', () => {
    expect(computeBeatStepIntervalMs(300)).toBe(200);
    expect(computeBeatStepIntervalMs(600)).toBe(100);
    expect(computeBeatStepIntervalMs(150)).toBe(400);
  });

  it('scales ambient breathing rate proportionally with reading speed', () => {
    expect(computeAmbientBreathHz(240)).toBe(1);
    expect(computeAmbientBreathHz(360)).toBe(1.5);
    expect(computeAmbientBreathHz(480)).toBe(2);
  });
});
