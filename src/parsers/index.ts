import type { ParsedBook } from '../core/types';
import { parseEpubBytes } from './epub';
import { parseFb2Bytes } from './fb2';
import { decodeTextBytes, parseMarkdown, parsePlainText } from './text';

export const ACCEPTED_EXTENSIONS = '.epub,.fb2,.fb2.zip,.txt,.md,.markdown';

function stripExtension(filename: string): string {
  return filename.replace(/(\.fb2\.zip|\.epub|\.fb2|\.txt|\.markdown|\.md)$/i, '').trim() || filename;
}

export async function parseFile(file: File): Promise<ParsedBook> {
  const lower = file.name.toLowerCase();
  const fallbackTitle = stripExtension(file.name);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let parsed: ParsedBook;

  if (lower.endsWith('.epub')) {
    parsed = parseEpubBytes(bytes, fallbackTitle);
  } else if (lower.endsWith('.fb2') || lower.endsWith('.fb2.zip')) {
    parsed = parseFb2Bytes(bytes, fallbackTitle);
  } else if (lower.endsWith('.md') || lower.endsWith('.markdown')) {
    parsed = parseMarkdown(decodeTextBytes(bytes), fallbackTitle, 'md');
  } else if (lower.endsWith('.txt')) {
    parsed = parsePlainText(decodeTextBytes(bytes), fallbackTitle, 'txt');
  } else {
    throw new Error(`UNSUPPORTED_FORMAT:${file.name}`);
  }

  if (parsed.tokens.length === 0) {
    throw new Error('EMPTY_BOOK');
  }

  return parsed;
}

export function parsePastedText(rawText: string, customTitle?: string): ParsedBook {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('EMPTY_BOOK');
  }

  const firstLine = trimmed.split('\n')[0].replace(/^#+\s*/, '').trim();
  const autoTitle = firstLine.length > 48 ? `${firstLine.slice(0, 48)}…` : firstLine;
  const title = customTitle?.trim() || autoTitle || 'Text';

  const looksLikeMarkdown = /^#{1,3}\s+/m.test(trimmed);
  const parsed = looksLikeMarkdown
    ? parseMarkdown(trimmed, title, 'paste')
    : parsePlainText(trimmed, title, 'paste');

  if (parsed.tokens.length === 0) {
    throw new Error('EMPTY_BOOK');
  }

  return parsed;
}

