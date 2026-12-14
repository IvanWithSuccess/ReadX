import { describe, expect, it } from 'vitest';
import { getCalibrationTokens, getSampleBook } from '../src/data/samples';
import { formatDuration, getTranslations, SUPPORTED_LANGUAGES } from '../src/i18n';
import { getLandingCopy } from '../src/i18n/landing-locales';

describe('Multi-language i18n coverage (8 locales)', () => {
  it('provides complete UI, landing, sample guide, and calibration data for every supported language', () => {
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual([
      'en',
      'ru',
      'uk',
      'es',
      'de',
      'fr',
      'pt',
      'pl',
    ]);

    for (const { code } of SUPPORTED_LANGUAGES) {
      const t = getTranslations(code);
      expect(t.appName).toBe('Unline');
      expect(t.calReadyWord.length).toBeGreaterThan(2);
      expect(t.installStepsIos.length).toBe(3);

      const landing = getLandingCopy(code);
      expect(landing.heroTitle.length).toBeGreaterThan(15);
      expect(landing.features.length).toBe(6);

      const sample = getSampleBook(code);
      expect(sample.tokens.length).toBeGreaterThan(80);
      expect(sample.chapters.length).toBeGreaterThanOrEqual(3);

      const calTokens = getCalibrationTokens(code);
      expect(calTokens.length).toBeGreaterThan(140);

      expect(formatDuration(3900, code)).toContain('1');
    }
  });
});

