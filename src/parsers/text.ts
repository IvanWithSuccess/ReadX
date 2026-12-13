import { tokenizeSections } from '../core/tokenizer';
import type { ParsedBook, ParsedSection } from '../core/types';

const TXT_CHAPTER_RE =
  /^(?:(?:глава|часть|раздел|розділ|частина|книга|эпилог|епілог|пролог|введение|вступ|предисловие|передмова|chapter|part|book|prologue|epilogue|introduction|capítulo|capitulo|parte|prólogo|epílogo|kapitel|teil|buch|vorwort|einleitung|chapitre|partie|livre|préface|rozdział|część|księga|wstęp)(?:\s|$|[.:—–-]).{0,80}|[IVXLCDM]+\.?(?:\s+.{1,60})?)$/i;

/**
 * Decodes raw bytes with UTF-8 first, falling back to Windows-1251 if
 * invalid UTF-8 byte sequences are encountered (common for Cyrillic TXT files).
 */
export function decodeTextBytes(bytes: Uint8Array): string {
  // Handle UTF-16 BOMs if present
  if (bytes.length >= 2) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) {
      return new TextDecoder('utf-16le').decode(bytes);
    }
    if (bytes[0] === 0xfe && bytes[1] === 0xff) {
      return new TextDecoder('utf-16be').decode(bytes);
    }
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    try {
      return new TextDecoder('windows-1251').decode(bytes);
    } catch {
      return new TextDecoder('utf-8').decode(bytes);
    }
  }
}

function stripMarkdownInline(line: string): string {
  return line
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/^>\s?/, '')
    .replace(/^[-*+]\s+/, '')
    .replace(/^\d+\.\s+/, '')
    .replace(/<[^>]+>/g, ' ')
    .trim();
}

export function parseMarkdown(
  rawText: string,
  fallbackTitle: string,
  format: 'md' | 'paste' = 'md',
): ParsedBook {
  const lines = rawText.replace(/\r\n?/g, '\n').split('\n');
  const sections: ParsedSection[] = [];
  let current: ParsedSection = { paragraphs: [] };
  let buffer: string[] = [];
  let inCodeBlock = false;
  let detectedTitle = '';

  const flushParagraph = () => {
    if (buffer.length > 0) {
      const joined = buffer.join(' ').trim();
      if (joined) current.paragraphs.push(joined);
      buffer = [];
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      flushParagraph();
      inCodeBlock = !inCodeBlock;
      continue;
    }

    if (inCodeBlock) {
      if (trimmed) current.paragraphs.push(trimmed);
      continue;
    }

    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      flushParagraph();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.+?)\s*#*$/);
    if (headingMatch) {
      flushParagraph();
      if (current.paragraphs.length > 0 || current.title) {
        sections.push(current);
      }
      const level = Math.min(headingMatch[1].length, 3);
      const headingText = stripMarkdownInline(headingMatch[2]);
      if (!detectedTitle && level === 1) {
        detectedTitle = headingText;
      }
      current = {
        title: headingText,
        level,
        paragraphs: [headingText],
      };
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      continue;
    }

    const cleaned = stripMarkdownInline(trimmed);
    if (cleaned) {
      buffer.push(cleaned);
    }
  }

  flushParagraph();
  if (current.paragraphs.length > 0 || current.title) {
    sections.push(current);
  }

  const { tokens, chapters } = tokenizeSections(sections);

  return {
    title: detectedTitle || fallbackTitle,
    author: '',
    format,
    tokens,
    chapters,
  };
}

export function parsePlainText(
  rawText: string,
  fallbackTitle: string,
  format: 'txt' | 'paste' = 'txt',
): ParsedBook {
  const blocks = rawText
    .replace(/\r\n?/g, '\n')
    .split(/\n{2,}/)
    .map((b) => b.replace(/\n+/g, ' ').trim())
    .filter(Boolean);

  const sections: ParsedSection[] = [];
  let current: ParsedSection = { paragraphs: [] };

  for (const block of blocks) {
    if (block.length <= 90 && TXT_CHAPTER_RE.test(block)) {
      if (current.paragraphs.length > 0 || current.title) {
        sections.push(current);
      }
      current = {
        title: block,
        level: 1,
        paragraphs: [block],
      };
    } else {
      current.paragraphs.push(block);
    }
  }

  if (current.paragraphs.length > 0 || current.title) {
    sections.push(current);
  }

  const { tokens, chapters } = tokenizeSections(sections);

  return {
    title: fallbackTitle,
    author: '',
    format,
    tokens,
    chapters,
  };
}
