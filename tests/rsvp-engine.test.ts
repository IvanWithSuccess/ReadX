import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RsvpEngine } from '../src/core/rsvp-engine';
import { tokenizeSections } from '../src/core/tokenizer';
import { getDefaultSettings } from '../src/storage/settings';

describe('RsvpEngine', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('advances tokens at configured WPM and stops cleanly at end', () => {
    const settings = { ...getDefaultSettings(), wpm: 600, smartPauses: false, rampUp: false };
    const engine = new RsvpEngine(settings);
    const { tokens } = tokenizeSections([{ paragraphs: ['One two three.'] }]);
    engine.load(tokens, 0);

    engine.play();
    expect(engine.getIsPlaying()).toBe(true);
    expect(engine.getIndex()).toBe(0);

    vi.advanceTimersByTime(100);
    expect(engine.getIndex()).toBe(1);

    vi.advanceTimersByTime(100);
    expect(engine.getIndex()).toBe(2);

    vi.advanceTimersByTime(100);
    expect(engine.getIsPlaying()).toBe(false);
    expect(engine.getSnapshot().isFinished).toBe(true);
  });

  it('jumps cleanly between sentences', () => {
    const engine = new RsvpEngine(getDefaultSettings());
    const { tokens } = tokenizeSections([
      { paragraphs: ['First sentence here. Second sentence now. Third one.'] },
    ]);
    engine.load(tokens, 0);

    engine.nextSentence();
    expect(tokens[engine.getIndex()].text).toBe('Second');

    engine.nextSentence();
    expect(tokens[engine.getIndex()].text).toBe('Third');

    engine.previousSentence();
    expect(tokens[engine.getIndex()].text).toBe('Second');

    engine.previousSentence();
    expect(tokens[engine.getIndex()].text).toBe('First');
  });
});

