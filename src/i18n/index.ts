import type { Language } from '../core/types';
import { DE } from './locales/de';
import { EN } from './locales/en';
import { ES } from './locales/es';
import { FR } from './locales/fr';
import { PL } from './locales/pl';
import { PT } from './locales/pt';
import { RU } from './locales/ru';
import { UK } from './locales/uk';
import type { Translations } from './types';

export { isSupportedLanguage, SUPPORTED_LANGUAGES } from './types';
export type { LandingCopy, LanguageOption, Translations } from './types';

const DICTIONARIES: Record<Language, Translations> = {
  en: EN,
  ru: RU,
  uk: UK,
  es: ES,
  de: DE,
  fr: FR,
  pt: PT,
  pl: PL,
};

export function getTranslations(lang: Language): Translations {
  return DICTIONARIES[lang] ?? EN;
}

const DURATION_UNITS: Record<Language, { h: string; m: string }> = {
  en: { h: 'h', m: 'min' },
  ru: { h: 'ч', m: 'мин' },
  uk: { h: 'год', m: 'хв' },
  es: { h: 'h', m: 'min' },
  de: { h: 'Std.', m: 'Min.' },
  fr: { h: 'h', m: 'min' },
  pt: { h: 'h', m: 'min' },
  pl: { h: 'godz.', m: 'min' },
};

export function formatDuration(seconds: number, lang: Language): string {
  const units = DURATION_UNITS[lang] ?? DURATION_UNITS.en;
  if (seconds <= 0) return `< 1 ${units.m}`;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.ceil((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs} ${units.h} ${mins} ${units.m}`;
  return `${mins} ${units.m}`;
}
