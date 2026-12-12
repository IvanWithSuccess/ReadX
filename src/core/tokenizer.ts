import type { Chapter, ParsedSection, ReaderSettings, Token } from './types';

const SENTENCE_END_RE = /[.!?…]["'»”’)\]]*$/u;
const CLAUSE_END_RE = /[,;:—–]["'»”’)\]]*$/u;
const CLEAN_WORD_RE = /[^\p{L}\p{N}]+/gu;
const NUMBER_RE = /\d/;

const RAMP_MULTIPLIERS = [1.65, 1.45, 1.3, 1.18, 1.1, 1.04];

/**
 * Splits exceptionally long hyphenated words into readable segments
 * while preserving the hyphen on the leading fragment.
 */
function splitRawWord(raw: string): string[] {
  const chars = Array.from(raw);
  if (chars.length <= 18) return [raw];

  if (raw.includes('-')) {
    const parts = raw.split('-').filter(Boolean);
    if (parts.length > 1) {
      return parts.map((part, idx) => (idx < parts.length - 1 ? `${part}-` : part));
    }
  }

  // Fallback for ultra-long unbroken strings (URLs, etc.)
  const chunks: string[] = [];
  for (let i = 0; i < chars.length; i += 16) {
    const slice = chars.slice(i, i + 16).join('');
    chunks.push(i + 16 < chars.length ? `${slice}‐` : slice);
  }
  return chunks;
}

function computePauseFactor(word: string, isParagraphEnd: boolean): number {
  let factor = 1.0;

  const coreLength = Array.from(word.replace(CLEAN_WORD_RE, '')).length;
  if (coreLength >= 9) {
    factor += Math.min((coreLength - 8) * 0.06, 0.55);
  }

  if (NUMBER_RE.test(word)) {
    factor += 0.18;
  }

  if (isParagraphEnd) {
    factor = Math.max(factor, 2.35);
  } else if (SENTENCE_END_RE.test(word)) {
    factor = Math.max(factor, 1.95);
  } else if (CLAUSE_END_RE.test(word)) {
    factor = Math.max(factor, 1.42);
  }

  return Number(factor.toFixed(2));
}

/**
 * Converts structured book sections into a flat array of RSVP tokens
 * and chapter jump points.
 */
export function tokenizeSections(sections: ParsedSection[]): {
  tokens: Token[];
  chapters: Chapter[];
} {
  const tokens: Token[] = [];
  const chapters: Chapter[] = [];

  for (const section of sections) {
    const startWordIndex = tokens.length;
    const chapterTitle = section.title?.trim();

    let chapterIndex = Math.max(chapters.length - 1, 0);
    if (chapterTitle) {
      chapterIndex = chapters.length;
      chapters.push({
        title: chapterTitle,
        wordIndex: startWordIndex,
        level: section.level ?? 1,
      });
    }

    for (const rawParagraph of section.paragraphs) {
      const normalized = rawParagraph
        .replace(/\u00A0/g, ' ')
        .replace(/[\r\t]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      if (!normalized) continue;

      const rawWords = normalized.split(' ').filter(Boolean);
      const words: string[] = [];
      for (const w of rawWords) {
        words.push(...splitRawWord(w));
      }

      if (words.length === 0) continue;

      let nextIsSentenceStart = true;

      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const isParagraphEnd = i === words.length - 1;
        const pauseFactor = computePauseFactor(word, isParagraphEnd);

        tokens.push({
          text: word,
          pauseFactor,
          isSentenceStart: nextIsSentenceStart,
          isParagraphEnd,
          chapterIndex,
        });

        nextIsSentenceStart = isParagraphEnd || SENTENCE_END_RE.test(word);
      }
    }
  }

  // Filter out empty trailing chapters pointing past the last token
  const validChapters = chapters.filter((ch) => ch.wordIndex < tokens.length);

  return { tokens, chapters: validChapters };
}

/**
 * Computes display duration in milliseconds for the current chunk.
 */
export function computeChunkDelayMs(
  tokens: Token[],
  startIndex: number,
  settings: Pick<ReaderSettings, 'wpm' | 'chunkSize' | 'smartPauses' | 'rampUp'>,
  rampStep: number,
): number {
  const count = Math.min(settings.chunkSize, tokens.length - startIndex);
  if (count <= 0) return 0;

  const baseMs = (60_000 / Math.max(settings.wpm, 50)) * count;
  let multiplier = 1.0;

  if (settings.smartPauses) {
    let maxPause = 1.0;
    for (let i = 0; i < count; i++) {
      const token = tokens[startIndex + i];
      if (token && token.pauseFactor > maxPause) {
        maxPause = token.pauseFactor;
      }
    }
    multiplier *= maxPause;
  }

  if (settings.rampUp && rampStep >= 0 && rampStep < RAMP_MULTIPLIERS.length) {
    multiplier *= RAMP_MULTIPLIERS[rampStep];
  }

  return Math.round(baseMs * multiplier);
}

/**
 * Returns the chunk of tokens to display together without crossing a paragraph boundary.
 */
export function getChunkSlice(tokens: Token[], startIndex: number, chunkSize: 1 | 2 | 3): Token[] {
  if (startIndex < 0 || startIndex >= tokens.length) return [];
  const slice: Token[] = [];
  for (let i = 0; i < chunkSize && startIndex + i < tokens.length; i++) {
    const token = tokens[startIndex + i];
    slice.push(token);
    if (token.isParagraphEnd) break;
  }
  return slice;
}

/**
 * Estimates remaining reading time in seconds.
 */
export function estimateRemainingSeconds(remainingWords: number, wpm: number, smartPauses: boolean): number {
  if (remainingWords <= 0 || wpm <= 0) return 0;
  // Average smart-pause overhead is ~14% across natural prose
  const overhead = smartPauses ? 1.14 : 1.0;
  return Math.ceil((remainingWords / wpm) * 60 * overhead);
}

