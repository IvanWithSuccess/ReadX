import { describe, expect, it } from 'vitest';
import { computeChunkDelayMs, getChunkSlice, tokenizeSections } from '../src/core/tokenizer';

describe('Tokenizer & rhythm timing', () => {
  it('tracks sentences, paragraphs, chapters, and smart pause factors', () => {
    const { tokens, chapters } = tokenizeSections([
      {
        title: 'Глава 1',
        level: 1,
        paragraphs: ['Привет, мир! Второе предложение.', 'Новый абзац.'],
      },
    ]);

    expect(chapters).toEqual([{ title: 'Глава 1', wordIndex: 0, level: 1 }]);
    expect(tokens.map((t) => t.text)).toEqual(['Привет,', 'мир!', 'Второе', 'предложение.', 'Новый', 'абзац.']);

    expect(tokens[0].isSentenceStart).toBe(true);
    expect(tokens[0].pauseFactor).toBeGreaterThan(1.3); // comma pause
    expect(tokens[1].pauseFactor).toBeGreaterThan(1.8); // exclamation pause
    expect(tokens[2].isSentenceStart).toBe(true); // after "мир!"
    expect(tokens[3].isParagraphEnd).toBe(true);
    expect(tokens[3].pauseFactor).toBeGreaterThanOrEqual(2.3);
    expect(tokens[4].isSentenceStart).toBe(true);
  });

  it('does not cross paragraph boundaries in multi-word chunks', () => {
    const { tokens } = tokenizeSections([
      { paragraphs: ['One two', 'Three four'] },
    ]);
    const chunk = getChunkSlice(tokens, 1, 3);
    expect(chunk.map((t) => t.text)).toEqual(['two']);
  });

  it('applies gentle ramp-up and smart pauses to chunk delay', () => {
    const { tokens } = tokenizeSections([{ paragraphs: ['Hello, world!'] }]);
    const baseSettings = { wpm: 300, chunkSize: 1 as const, smartPauses: false, rampUp: false };
    expect(computeChunkDelayMs(tokens, 0, baseSettings, 10)).toBe(200);

    const smartSettings = { wpm: 300, chunkSize: 1 as const, smartPauses: true, rampUp: false };
    expect(computeChunkDelayMs(tokens, 0, smartSettings, 10)).toBeGreaterThan(250);

    const rampSettings = { wpm: 300, chunkSize: 1 as const, smartPauses: false, rampUp: true };
    const firstWordDelay = computeChunkDelayMs(tokens, 0, rampSettings, 0);
    const steadyWordDelay = computeChunkDelayMs(tokens, 0, rampSettings, 10);
    expect(firstWordDelay).toBeGreaterThan(steadyWordDelay);
  });
});

