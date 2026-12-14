import { DEFAULT_BASE_WPM, MAX_WPM, MIN_WPM } from '../core/presets';
import type { BeatMode, Language, ReaderSettings, ThemeId } from '../core/types';
import { isSupportedLanguage } from '../i18n/types';

const SETTINGS_KEY = 'unline.settings.v1';
const LEGACY_SETTINGS_KEY = 'readx.settings.v1';
const LAST_BOOK_KEY = 'unline.lastBookId.v1';
const CALIBRATION_SEEN_KEY = 'unline.calibrationSeen.v1';
const LEGACY_CALIBRATION_SEEN_KEY = 'readx.calibrationSeen.v1';
const FEEDBACK_STATE_KEY = 'unline.feedbackState.v1';

export const FEEDBACK_PROMPT_WORD_THRESHOLD = 250;

export interface FeedbackState {
  wordsRead: number;
  dismissed: boolean;
  submitted: boolean;
}

export const DEFAULT_FONT_SIZE = 54;
export const DEFAULT_BEAT_VOLUME = 0.35;
export const DEFAULT_ORP_COLOR = '#ef4444';

export const THEME_META_COLORS: Record<ThemeId, string> = {
  dark: '#0c0d10',
  amoled: '#000000',
  light: '#f7f7f4',
  sepia: '#f3ebd8',
};

export const ORP_COLOR_PRESETS = [
  { id: 'vermilion', value: '#ef4444' },
  { id: 'amber', value: '#f59e0b' },
  { id: 'cyan', value: '#06b6d4' },
  { id: 'emerald', value: '#10b981' },
] as const;

export function detectBrowserLanguage(): Language {
  if (typeof navigator === 'undefined') return 'en';
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language];
  for (const raw of langs) {
    const base = (raw ?? '').toLowerCase().split('-')[0];
    if (isSupportedLanguage(base)) return base;
  }
  return 'en';
}

export function getDefaultSettings(language?: Language): ReaderSettings {
  return {
    wpm: DEFAULT_BASE_WPM,
    calibratedBaseWpm: null,
    chunkSize: 1,
    smartPauses: true,
    rampUp: true,
    theme: 'dark',
    font: 'sans',
    fontSize: DEFAULT_FONT_SIZE,
    orpColor: DEFAULT_ORP_COLOR,
    showReticle: true,
    showContext: false,
    holdToRead: false,
    beatMode: 'off',
    beatVolume: DEFAULT_BEAT_VOLUME,
    language: language ?? detectBrowserLanguage(),
  };
}

export function loadSettings(): ReaderSettings {
  const defaults = getDefaultSettings();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY) ?? localStorage.getItem(LEGACY_SETTINGS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
    return {
      wpm: clampNumber(parsed.wpm, MIN_WPM, MAX_WPM, defaults.wpm),
      calibratedBaseWpm:
        typeof parsed.calibratedBaseWpm === 'number' && !Number.isNaN(parsed.calibratedBaseWpm)
          ? clampNumber(parsed.calibratedBaseWpm, 120, 900, DEFAULT_BASE_WPM)
          : null,
      chunkSize: parsed.chunkSize === 2 || parsed.chunkSize === 3 ? parsed.chunkSize : 1,
      smartPauses: typeof parsed.smartPauses === 'boolean' ? parsed.smartPauses : defaults.smartPauses,
      rampUp: typeof parsed.rampUp === 'boolean' ? parsed.rampUp : defaults.rampUp,
      theme: isThemeId(parsed.theme) ? parsed.theme : defaults.theme,
      font: parsed.font === 'serif' || parsed.font === 'mono' ? parsed.font : 'sans',
      fontSize: clampNumber(parsed.fontSize, 28, 96, defaults.fontSize),
      orpColor:
        typeof parsed.orpColor === 'string' && /^#[0-9a-f]{6}$/i.test(parsed.orpColor)
          ? parsed.orpColor
          : defaults.orpColor,
      showReticle: typeof parsed.showReticle === 'boolean' ? parsed.showReticle : defaults.showReticle,
      showContext: typeof parsed.showContext === 'boolean' ? parsed.showContext : defaults.showContext,
      holdToRead: typeof parsed.holdToRead === 'boolean' ? parsed.holdToRead : defaults.holdToRead,
      beatMode: isBeatMode(parsed.beatMode) ? parsed.beatMode : defaults.beatMode,
      beatVolume:
        typeof parsed.beatVolume === 'number' && !Number.isNaN(parsed.beatVolume)
          ? Math.min(1, Math.max(0.05, Number(parsed.beatVolume.toFixed(2))))
          : defaults.beatVolume,
      language: isSupportedLanguage(parsed.language) ? parsed.language : defaults.language,
    };
  } catch {
    return defaults;
  }
}

export function saveSettings(settings: ReaderSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function applySettingsToDocument(settings: ReaderSettings): void {
  const root = document.documentElement;
  root.dataset.theme = settings.theme;
  root.dataset.font = settings.font;
  root.lang = settings.language;
  root.style.setProperty('--orp-color', settings.orpColor);
  root.style.setProperty('--reader-font-size', `${settings.fontSize}px`);

  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.content = THEME_META_COLORS[settings.theme];
  }
}

export function getLastBookId(): string | null {
  try {
    return localStorage.getItem(LAST_BOOK_KEY);
  } catch {
    return null;
  }
}

export function setLastBookId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(LAST_BOOK_KEY, id);
    } else {
      localStorage.removeItem(LAST_BOOK_KEY);
    }
  } catch {
    // Ignore
  }
}

export function hasSeenCalibrationPrompt(): boolean {
  try {
    return (
      localStorage.getItem(CALIBRATION_SEEN_KEY) === '1' ||
      localStorage.getItem(LEGACY_CALIBRATION_SEEN_KEY) === '1'
    );
  } catch {
    return true;
  }
}

export function markCalibrationPromptSeen(): void {
  try {
    localStorage.setItem(CALIBRATION_SEEN_KEY, '1');
  } catch {
    // Ignore
  }
}

export function loadFeedbackState(): FeedbackState {
  try {
    const raw = localStorage.getItem(FEEDBACK_STATE_KEY);
    if (!raw) return { wordsRead: 0, dismissed: false, submitted: false };
    const parsed = JSON.parse(raw) as Partial<FeedbackState>;
    return {
      wordsRead: typeof parsed.wordsRead === 'number' && parsed.wordsRead > 0 ? Math.floor(parsed.wordsRead) : 0,
      dismissed: Boolean(parsed.dismissed),
      submitted: Boolean(parsed.submitted),
    };
  } catch {
    return { wordsRead: 0, dismissed: false, submitted: false };
  }
}

function saveFeedbackState(state: FeedbackState): void {
  try {
    localStorage.setItem(FEEDBACK_STATE_KEY, JSON.stringify(state));
  } catch {
    // Ignore
  }
}

export function recordReadWordsForFeedback(deltaWords: number): FeedbackState {
  const current = loadFeedbackState();
  if (deltaWords <= 0 || current.dismissed || current.submitted) return current;
  const next: FeedbackState = {
    ...current,
    wordsRead: current.wordsRead + Math.floor(deltaWords),
  };
  saveFeedbackState(next);
  return next;
}

export function markFeedbackDismissed(): void {
  const current = loadFeedbackState();
  saveFeedbackState({ ...current, dismissed: true });
}

export function markFeedbackSubmitted(): void {
  const current = loadFeedbackState();
  saveFeedbackState({ ...current, dismissed: true, submitted: true });
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function isThemeId(value: unknown): value is ThemeId {
  return value === 'dark' || value === 'amoled' || value === 'light' || value === 'sepia';
}

function isBeatMode(value: unknown): value is BeatMode {
  return (
    value === 'off' ||
    value === 'pulse' ||
    value === 'lofi' ||
    value === 'tick' ||
    value === 'ambient'
  );
}
