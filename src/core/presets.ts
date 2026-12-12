import type { SpeedPreset, SpeedPresetId, Token } from './types';

export const DEFAULT_BASE_WPM = 300;
export const MIN_WPM = 80;
export const MAX_WPM = 1200;

function roundTo10(value: number): number {
  return Math.min(MAX_WPM, Math.max(MIN_WPM, Math.round(value / 10) * 10));
}

/**
 * Generates 4 personalized reading presets derived from a user's
 * comfortable base WPM (either calibrated via the Speed Test or the 300 WPM default).
 */
export function getSpeedPresets(baseWpm: number | null): SpeedPreset[] {
  const anchor = roundTo10(baseWpm ?? DEFAULT_BASE_WPM);
  return [
    { id: 'slow', wpm: roundTo10(anchor * 0.75), multiplier: 0.75 },
    { id: 'comfort', wpm: anchor, multiplier: 1.0 },
    { id: 'fast', wpm: roundTo10(anchor * 1.25), multiplier: 1.25 },
    { id: 'turbo', wpm: roundTo10(anchor * 1.55), multiplier: 1.55 },
  ];
}

export interface CalibrationBreakdown {
  stopWpm: number;
  estimatedLimitWpm: number;
  comfortWpm: number;
}

/**
 * Accounts for human reaction & realization overshoot (pressing Stop a couple
 * of speed steps *after* comprehension already started breaking down), then
 * computes a sustainable long-session Comfort WPM (~84% of the true limit).
 */
export function estimateCalibrationBreakdown(
  stopWpm: number,
  startWpm = 180,
): CalibrationBreakdown {
  const climbed = Math.max(0, stopWpm - startWpm);
  // Readers typically overshoot 1.5–2 steps (~16% of climbed range, up to 45 WPM)
  // before realizing comprehension is lost and hitting Stop.
  const overshootRollback = Math.min(45, Math.round(climbed * 0.16));
  const estimatedLimitWpm = Math.max(140, roundTo10(stopWpm - overshootRollback));
  const comfortWpm = Math.min(750, Math.max(140, roundTo10(estimatedLimitWpm * 0.84)));

  return {
    stopWpm: roundTo10(stopWpm),
    estimatedLimitWpm,
    comfortWpm,
  };
}

/**
 * Converts the WPM at the moment the user pressed Stop into a
 * sustainable personal Comfort WPM.
 */
export function computeCalibratedBaseWpm(stopWpm: number, startWpm = 180): number {
  return estimateCalibrationBreakdown(stopWpm, startWpm).comfortWpm;
}

/**
 * Finds the preset matching the current WPM (within ±5 WPM), if any.
 */
export function getActivePresetId(wpm: number, baseWpm: number | null): SpeedPresetId | null {
  const presets = getSpeedPresets(baseWpm);
  for (const preset of presets) {
    if (Math.abs(preset.wpm - wpm) <= 5) {
      return preset.id;
    }
  }
  return null;
}

/**
 * Extracts a compact, human-readable snippet around a bookmarked word index.
 */
export function buildBookmarkExcerpt(tokens: Token[], wordIndex: number): string {
  if (tokens.length === 0) return '';
  const safeIdx = Math.min(Math.max(0, wordIndex), tokens.length - 1);
  const start = Math.max(0, safeIdx - 3);
  const end = Math.min(tokens.length, safeIdx + 6);
  const prefix = start > 0 ? '…' : '';
  const suffix = end < tokens.length ? '…' : '';
  const snippet = tokens
    .slice(start, end)
    .map((tk) => tk.text)
    .join(' ');
  return `${prefix}${snippet}${suffix}`;
}

