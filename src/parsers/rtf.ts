import type { ParsedBook } from '../core/types';
import { parsePlainText } from './text';

const SKIP_DESTINATIONS = new Set([
  'fonttbl',
  'colortbl',
  'stylesheet',
  'info',
  'pict',
  'object',
  'header',
  'footer',
  'headerl',
  'headerr',
  'headerf',
  'footerl',
  'footerr',
  'footerf',
  'listtable',
  'listoverridetable',
  'revtbl',
  'rsidtbl',
  'generator',
  'themedata',
  'colorschememapping',
  'datastore',
  'latentstyles',
  'xmlnstbl',
]);

function resolveCodePageEncoding(codePage: number): string {
  switch (codePage) {
    case 1251:
      return 'windows-1251';
    case 1250:
      return 'windows-1250';
    case 1252:
      return 'windows-1252';
    case 1254:
      return 'windows-1254';
    case 1253:
      return 'windows-1253';
    default:
      return 'windows-1252';
  }
}

/**
 * Lightweight client-side RTF text extractor supporting Unicode (`\uN`)
 * and Windows codepages (`\ansicpg1251` Cyrillic / `1252` Latin `\'xx`).
 */
export function parseRtfBytes(bytes: Uint8Array, fallbackTitle: string): ParsedBook {
  const raw = new TextDecoder('latin1').decode(bytes);
  const cpgMatch = raw.match(/\\ansicpg(\d+)/);
  const encoding = resolveCodePageEncoding(cpgMatch ? Number(cpgMatch[1]) : 1252);
  let byteDecoder: TextDecoder;
  try {
    byteDecoder = new TextDecoder(encoding);
  } catch {
    byteDecoder = new TextDecoder('windows-1252');
  }

  const stack: Array<{ uc: number; skip: boolean }> = [];
  let uc = 1;
  let skip = false;
  let out = '';
  let hexBuffer: number[] = [];

  const flushHex = () => {
    if (hexBuffer.length === 0) return;
    if (!skip) {
      out += byteDecoder.decode(new Uint8Array(hexBuffer));
    }
    hexBuffer = [];
  };

  let i = 0;
  const len = raw.length;

  while (i < len) {
    const ch = raw[i];

    if (ch === '{') {
      flushHex();
      stack.push({ uc, skip });
      i += 1;
      continue;
    }

    if (ch === '}') {
      flushHex();
      const prev = stack.pop();
      if (prev) {
        uc = prev.uc;
        skip = prev.skip;
      }
      i += 1;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      i += 1;
      continue;
    }

    if (ch === '\\') {
      i += 1;
      if (i >= len) break;
      const next = raw[i];

      // Hex escaped byte: \'xx
      if (next === "'") {
        const hex = raw.slice(i + 1, i + 3);
        const byteVal = parseInt(hex, 16);
        if (!Number.isNaN(byteVal)) {
          hexBuffer.push(byteVal);
        }
        i += 3;
        continue;
      }

      flushHex();

      // Ignorable destination marker: \*
      if (next === '*') {
        skip = true;
        i += 1;
        continue;
      }

      // Escaped literal characters or special control symbols
      if (next === '\\' || next === '{' || next === '}') {
        if (!skip) out += next;
        i += 1;
        continue;
      }
      if (next === '~') {
        if (!skip) out += ' ';
        i += 1;
        continue;
      }
      if (next === '_' || next === '-') {
        if (!skip && next === '_') out += '-';
        i += 1;
        continue;
      }
      if (next === '\r' || next === '\n') {
        if (!skip) out += '\n\n';
        i += 1;
        continue;
      }

      // Control word: \[a-z]+(-?\d+)?[ ]?
      const wordMatch = raw.slice(i).match(/^([a-z]+)(-?\d+)? ?/i);
      if (!wordMatch) {
        i += 1;
        continue;
      }

      const word = wordMatch[1].toLowerCase();
      const param = wordMatch[2] !== undefined ? Number(wordMatch[2]) : null;
      i += wordMatch[0].length;

      if (SKIP_DESTINATIONS.has(word)) {
        skip = true;
        continue;
      }

      if (word === 'uc' && param !== null) {
        uc = Math.max(0, param);
        continue;
      }

      if (word === 'u' && param !== null) {
        if (!skip) {
          const codeUnit = param < 0 ? param + 65536 : param;
          out += String.fromCharCode(codeUnit);
        }
        // Skip `uc` fallback ANSI replacement characters immediately following \uN
        let toSkip = uc;
        while (toSkip > 0 && i < len) {
          if (raw[i] === '\\' && raw[i + 1] === "'") {
            i += 4;
          } else if (raw[i] === '{' || raw[i] === '}') {
            break;
          } else {
            i += 1;
          }
          toSkip -= 1;
        }
        continue;
      }

      if (!skip) {
        if (word === 'par' || word === 'line') {
          out += '\n\n';
        } else if (word === 'tab') {
          out += ' ';
        } else if (word === 'emdash') {
          out += '—';
        } else if (word === 'endash') {
          out += '–';
        } else if (word === 'lquote' || word === 'rquote') {
          out += '’';
        } else if (word === 'ldblquote') {
          out += '«';
        } else if (word === 'rdblquote') {
          out += '»';
        }
      }
      continue;
    }

    flushHex();
    if (!skip) {
      out += ch;
    }
    i += 1;
  }

  flushHex();

  const parsed = parsePlainText(out, fallbackTitle, 'txt');
  return {
    ...parsed,
    format: 'rtf',
  };
}

