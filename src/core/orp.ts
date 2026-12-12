import type { OrpParts } from './types';

const LEADING_PUNCT_RE = /^[\s"'«»„“”‘’([{\-–—…¡¿]+/u;
const TRAILING_PUNCT_RE = /[\s"'«»„“”‘’)\]}.,!?;:…\-–—]+$/u;

/**
 * Computes the Optimal Recognition Point (ORP) index inside a clean word.
 * Empirically sits roughly 25-35% into the word so the eye recognizes it
 * without saccadic movement.
 */
export function computeCoreOrpIndex(coreLength: number): number {
  if (coreLength <= 1) return 0;
  if (coreLength <= 5) return 1;
  if (coreLength <= 9) return 2;
  if (coreLength <= 13) return 3;
  return 4;
}

/**
 * Splits a single token or multi-word chunk into { before, pivot, after }
 * where `pivot` is the single character centered inside the focal reticle.
 */
export function splitOrp(text: string): OrpParts {
  const chars = Array.from(text);
  if (chars.length === 0) {
    return { before: '', pivot: '', after: '', fullText: '' };
  }

  // Multi-word chunk: focus ~35% into the chunk on a non-whitespace char
  if (text.includes(' ')) {
    let target = Math.floor(chars.length * 0.35);
    target = Math.min(Math.max(target, 0), chars.length - 1);
    if (chars[target] === ' ') {
      if (target + 1 < chars.length && chars[target + 1] !== ' ') {
        target += 1;
      } else if (target - 1 >= 0 && chars[target - 1] !== ' ') {
        target -= 1;
      }
    }
    return {
      before: chars.slice(0, target).join(''),
      pivot: chars[target] ?? '',
      after: chars.slice(target + 1).join(''),
      fullText: text,
    };
  }

  const leadingMatch = text.match(LEADING_PUNCT_RE);
  const leadingLen = leadingMatch ? Array.from(leadingMatch[0]).length : 0;

  const trimmedStart = text.slice(leadingMatch ? leadingMatch[0].length : 0);
  const core = trimmedStart.replace(TRAILING_PUNCT_RE, '');
  const coreChars = Array.from(core);

  let pivotIndex: number;
  if (coreChars.length === 0) {
    pivotIndex = Math.floor((chars.length - 1) / 2);
  } else {
    pivotIndex = Math.min(leadingLen + computeCoreOrpIndex(coreChars.length), chars.length - 1);
  }

  return {
    before: chars.slice(0, pivotIndex).join(''),
    pivot: chars[pivotIndex] ?? '',
    after: chars.slice(pivotIndex + 1).join(''),
    fullText: text,
  };
}

