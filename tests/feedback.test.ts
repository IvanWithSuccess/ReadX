import { describe, expect, it } from 'vitest';
import { getDefaultSettings } from '../src/storage/settings';
import {
  buildAnonymousSetupSummary,
  buildGithubFeedbackUrl,
  formatFeedbackText,
} from '../src/ui/feedback-modal';

describe('Opt-in zero-tracking feedback helpers', () => {
  it('builds an anonymous setup summary with zero book titles or personal data', () => {
    const summary = buildAnonymousSetupSummary({
      settings: getDefaultSettings('en'),
      bookFormat: 'pdf',
    });
    expect(summary).toContain('lang=en');
    expect(summary).toContain('theme=dark');
    expect(summary).toContain('format=pdf');
  });

  it('formats a clean feedback message and pre-filled GitHub Issue URL', () => {
    const payload = {
      rating: 5,
      tags: ['speed' as const, 'formats' as const],
      comment: 'PDF de-hyphenation works great!',
      setupSummary: 'v1.0.0 · lang=en · wpm=360',
    };

    const text = formatFeedbackText(payload);
    expect(text).toContain('★★★★★ (5/5)');
    expect(text).toContain('speed, formats');
    expect(text).toContain('PDF de-hyphenation works great!');

    const url = buildGithubFeedbackUrl(payload, 'https://github.com/IvanWithSuccess/Unline');
    expect(url).toContain('https://github.com/IvanWithSuccess/Unline/issues/new?');
    expect(url).toContain('labels=feedback');
    expect(url).toContain('PDF+de-hyphenation');
  });
});

