import { unzipSync } from 'fflate';
import type { ParsedBook } from '../core/types';
import { parseDocxBytes } from './docx';
import { parseEpubBytes } from './epub';
import { parseFb2Bytes } from './fb2';
import { parseHtmlBytes } from './html';
import { parsePdfBytes } from './pdf';
import { parseRtfBytes } from './rtf';
import { decodeTextBytes, parseMarkdown, parsePlainText } from './text';

// macOS Finder & iOS Files only inspect the final extension (.zip), not compound
// extensions like .fb2.zip — include .zip and standard MIME types so all formats are selectable.
export const ACCEPTED_EXTENSIONS =
  '.epub,.fb2,.pdf,.docx,.zip,.txt,.md,.markdown,.html,.htm,.rtf,' +
  'application/epub+zip,application/pdf,' +
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document,' +
  'application/zip,application/x-zip-compressed,' +
  'text/plain,text/markdown,text/html,application/rtf,text/rtf';

function stripExtension(filename: string): string {
  return (
    filename
      .replace(/(\.fb2\.zip|\.epub|\.fb2|\.pdf|\.docx|\.zip|\.txt|\.markdown|\.md|\.html?|\.rtf)$/i, '')
      .trim() || filename
  );
}

async function parseZipArchive(bytes: Uint8Array, fallbackTitle: string, fileName: string): Promise<ParsedBook> {
  const entries = unzipSync(bytes);
  const names = Object.keys(entries);

  const fb2Name = names.find((n) => n.toLowerCase().endsWith('.fb2'));
  if (fb2Name) {
    return parseFb2Bytes(entries[fb2Name], fallbackTitle);
  }

  if (names.some((n) => n.toLowerCase() === 'meta-inf/container.xml')) {
    return parseEpubBytes(bytes, fallbackTitle);
  }

  if (names.some((n) => n.toLowerCase() === 'word/document.xml')) {
    return parseDocxBytes(bytes, fallbackTitle);
  }

  const docxName = names.find((n) => n.toLowerCase().endsWith('.docx'));
  if (docxName) {
    return parseDocxBytes(entries[docxName], fallbackTitle);
  }

  const pdfName = names.find((n) => n.toLowerCase().endsWith('.pdf'));
  if (pdfName) {
    return parsePdfBytes(entries[pdfName], fallbackTitle);
  }

  const epubName = names.find((n) => n.toLowerCase().endsWith('.epub'));
  if (epubName) {
    return parseEpubBytes(entries[epubName], fallbackTitle);
  }

  const htmlName = names.find((n) => /\.(html?)$/i.test(n));
  if (htmlName) {
    return parseHtmlBytes(entries[htmlName], fallbackTitle);
  }

  const rtfName = names.find((n) => n.toLowerCase().endsWith('.rtf'));
  if (rtfName) {
    return parseRtfBytes(entries[rtfName], fallbackTitle);
  }

  const mdName = names.find((n) => /\.(md|markdown)$/i.test(n));
  if (mdName) {
    return parseMarkdown(decodeTextBytes(entries[mdName]), fallbackTitle, 'md');
  }

  const txtName = names.find((n) => n.toLowerCase().endsWith('.txt'));
  if (txtName) {
    return parsePlainText(decodeTextBytes(entries[txtName]), fallbackTitle, 'txt');
  }

  throw new Error(`UNSUPPORTED_FORMAT:${fileName}`);
}

export async function parseFile(file: File): Promise<ParsedBook> {
  const lower = file.name.toLowerCase();
  const fallbackTitle = stripExtension(file.name);
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  let parsed: ParsedBook;

  if (lower.endsWith('.epub')) {
    parsed = parseEpubBytes(bytes, fallbackTitle);
  } else if (lower.endsWith('.fb2')) {
    parsed = parseFb2Bytes(bytes, fallbackTitle);
  } else if (lower.endsWith('.pdf')) {
    parsed = await parsePdfBytes(bytes, fallbackTitle);
  } else if (lower.endsWith('.docx')) {
    parsed = parseDocxBytes(bytes, fallbackTitle);
  } else if (lower.endsWith('.zip')) {
    parsed = await parseZipArchive(bytes, fallbackTitle, file.name);
  } else if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    parsed = parseHtmlBytes(bytes, fallbackTitle);
  } else if (lower.endsWith('.rtf')) {
    parsed = parseRtfBytes(bytes, fallbackTitle);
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
