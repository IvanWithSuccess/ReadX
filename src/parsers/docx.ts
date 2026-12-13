import { unzipSync } from 'fflate';
import { tokenizeSections } from '../core/tokenizer';
import type { ParsedBook, ParsedSection } from '../core/types';

function findZipEntry(files: Record<string, Uint8Array>, target: string): Uint8Array | undefined {
  if (files[target]) return files[target];
  const lower = target.toLowerCase();
  const key = Object.keys(files).find((k) => k.toLowerCase() === lower);
  return key ? files[key] : undefined;
}

function getFirstByLocalName(parent: Document | Element, localName: string): Element | null {
  const all = parent.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName.toLowerCase() === localName) {
      return all[i];
    }
  }
  return null;
}

function getAllByLocalName(parent: Document | Element, localName: string): Element[] {
  const result: Element[] = [];
  const all = parent.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName.toLowerCase() === localName) {
      result.push(all[i]);
    }
  }
  return result;
}

function detectHeadingLevel(pEl: Element): number | null {
  const pPr = getFirstByLocalName(pEl, 'ppr');
  if (!pPr) return null;

  const pStyle = getFirstByLocalName(pPr, 'pstyle');
  if (pStyle) {
    const val = (
      pStyle.getAttribute('w:val') ??
      pStyle.getAttribute('val') ??
      ''
    ).toLowerCase();
    const match = val.match(/(?:heading|заголовок|titre|überschrift|encabezado|nagłówek|título)\s*([1-6])/i);
    if (match) {
      return Math.min(Number(match[1]), 3);
    }
    if (val === 'title' || val === 'название') {
      return 1;
    }
  }

  const outlineLvl = getFirstByLocalName(pPr, 'outlinelvl');
  if (outlineLvl) {
    const raw = outlineLvl.getAttribute('w:val') ?? outlineLvl.getAttribute('val');
    if (raw !== null) {
      const lvl = Number(raw);
      if (!Number.isNaN(lvl) && lvl >= 0 && lvl <= 2) {
        return lvl + 1;
      }
    }
  }

  return null;
}

function extractParagraphText(pEl: Element): string {
  const chunks: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.localName.toLowerCase();

    // Skip deleted tracked changes, footnotes metadata, or binary drawings
    if (tag === 'del' || tag === 'instrtext' || tag === 'drawing' || tag === 'pict') {
      return;
    }

    if (tag === 't') {
      chunks.push(el.textContent ?? '');
      return;
    }

    if (tag === 'tab') {
      chunks.push(' ');
      return;
    }

    if (tag === 'br' || tag === 'cr') {
      chunks.push('\n');
      return;
    }

    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }
  };

  for (const child of Array.from(pEl.childNodes)) {
    walk(child);
  }

  return chunks
    .join('')
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

export function parseDocxBytes(bytes: Uint8Array, fallbackTitle: string): ParsedBook {
  const files = unzipSync(bytes);
  const decoder = new TextDecoder('utf-8');
  const parser = new DOMParser();

  const documentBytes = findZipEntry(files, 'word/document.xml');
  if (!documentBytes) {
    throw new Error('Invalid DOCX: missing word/document.xml');
  }

  // Optional core metadata (title & author)
  let title = fallbackTitle;
  let author = '';
  const coreBytes = findZipEntry(files, 'docProps/core.xml');
  if (coreBytes) {
    const coreDoc = parser.parseFromString(decoder.decode(coreBytes), 'application/xml');
    const coreTitle = (getFirstByLocalName(coreDoc, 'title')?.textContent ?? '').replace(/\s+/g, ' ').trim();
    const coreCreator = (getFirstByLocalName(coreDoc, 'creator')?.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (coreTitle) title = coreTitle;
    if (coreCreator) author = coreCreator;
  }

  const doc = parser.parseFromString(decoder.decode(documentBytes), 'application/xml');
  const body = getFirstByLocalName(doc, 'body') ?? doc.documentElement;
  if (!body) {
    throw new Error('EMPTY_BOOK');
  }

  const sections: ParsedSection[] = [];
  let current: ParsedSection = { paragraphs: [] };

  const paragraphs = getAllByLocalName(body, 'p');
  for (const pEl of paragraphs) {
    const rawText = extractParagraphText(pEl);
    if (!rawText) continue;

    const headingLevel = detectHeadingLevel(pEl);
    if (headingLevel !== null && rawText.length <= 160 && /[\p{L}\p{N}]/u.test(rawText)) {
      if (current.paragraphs.length > 0 || current.title) {
        sections.push(current);
      }
      const cleanHeading = rawText.replace(/\n+/g, ' ').trim();
      current = {
        title: cleanHeading,
        level: headingLevel,
        paragraphs: [cleanHeading],
      };
      continue;
    }

    for (const line of rawText.split('\n')) {
      const cleaned = line.trim();
      if (cleaned) current.paragraphs.push(cleaned);
    }
  }

  if (current.paragraphs.length > 0 || current.title) {
    sections.push(current);
  }

  const { tokens, chapters } = tokenizeSections(sections);

  return {
    title,
    author,
    format: 'docx',
    tokens,
    chapters,
  };
}

