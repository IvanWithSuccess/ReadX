import { unzipSync } from 'fflate';
import { tokenizeSections } from '../core/tokenizer';
import type { ParsedBook, ParsedSection } from '../core/types';
import { decodeTextBytes } from './text';

function decodeXmlBytes(bytes: Uint8Array): string {
  // Inspect ASCII header for <?xml ... encoding="..."?>
  const headSlice = bytes.slice(0, Math.min(bytes.length, 256));
  const asciiHead = new TextDecoder('latin1').decode(headSlice);
  const encMatch = asciiHead.match(/encoding=["']([^"']+)["']/i);
  if (encMatch) {
    const encoding = encMatch[1].trim().toLowerCase();
    try {
      return new TextDecoder(encoding).decode(bytes);
    } catch {
      // Fallback below
    }
  }
  return decodeTextBytes(bytes);
}

function getDirectChildrenByLocalName(el: Element, localName: string): Element[] {
  const result: Element[] = [];
  for (const child of Array.from(el.children)) {
    if (child.localName.toLowerCase() === localName) {
      result.push(child);
    }
  }
  return result;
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

function extractText(el: Element | null): string {
  if (!el) return '';
  return (el.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function extractParagraphsFromElement(el: Element): string[] {
  const paragraphs: string[] = [];
  for (const child of Array.from(el.children)) {
    const tag = child.localName.toLowerCase();
    if (tag === 'p' || tag === 'subtitle' || tag === 'v' || tag === 'text-author') {
      const text = extractText(child);
      if (text) paragraphs.push(text);
    } else if (tag === 'poem' || tag === 'stanza' || tag === 'cite' || tag === 'epigraph') {
      paragraphs.push(...extractParagraphsFromElement(child));
    }
  }
  return paragraphs;
}

function walkSection(sectionEl: Element, level: number, output: ParsedSection[]): void {
  const titleEl = getDirectChildrenByLocalName(sectionEl, 'title')[0];
  const titleText = titleEl
    ? extractParagraphsFromElement(titleEl).join(' — ') || extractText(titleEl)
    : undefined;

  const ownParagraphs: string[] = [];
  const childSections: Element[] = [];

  for (const child of Array.from(sectionEl.children)) {
    const tag = child.localName.toLowerCase();
    if (tag === 'title') continue;
    if (tag === 'section') {
      childSections.push(child);
    } else if (tag === 'p' || tag === 'subtitle' || tag === 'text-author') {
      const text = extractText(child);
      if (text) ownParagraphs.push(text);
    } else if (tag === 'poem' || tag === 'cite' || tag === 'epigraph') {
      ownParagraphs.push(...extractParagraphsFromElement(child));
    }
  }

  if (titleText || ownParagraphs.length > 0) {
    const paragraphs = titleText ? [titleText, ...ownParagraphs] : ownParagraphs;
    output.push({
      title: titleText,
      level: Math.min(level, 3),
      paragraphs,
    });
  }

  for (const childSection of childSections) {
    walkSection(childSection, level + 1, output);
  }
}

function extractCover(doc: Document, titleInfo: Element | null): string | undefined {
  if (!titleInfo) return undefined;
  const coverpage = getFirstByLocalName(titleInfo, 'coverpage');
  if (!coverpage) return undefined;
  const img = getFirstByLocalName(coverpage, 'image');
  if (!img) return undefined;

  let href = '';
  for (const attr of Array.from(img.attributes)) {
    if (attr.localName === 'href' || attr.name.endsWith(':href')) {
      href = attr.value;
      break;
    }
  }
  const binaryId = href.replace(/^#/, '');
  if (!binaryId) return undefined;

  const binaries = doc.getElementsByTagName('*');
  for (let i = 0; i < binaries.length; i++) {
    const el = binaries[i];
    if (el.localName.toLowerCase() === 'binary' && el.getAttribute('id') === binaryId) {
      const contentType = el.getAttribute('content-type') || 'image/jpeg';
      const base64 = (el.textContent ?? '').replace(/\s+/g, '');
      if (base64.length > 0 && base64.length < 1_500_000) {
        return `data:${contentType};base64,${base64}`;
      }
    }
  }
  return undefined;
}

export function parseFb2Bytes(bytes: Uint8Array, fallbackTitle: string): ParsedBook {
  let xmlBytes = bytes;

  // Support .fb2.zip archives seamlessly
  if (bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const unzipped = unzipSync(bytes);
    const fb2EntryName = Object.keys(unzipped).find((name) => name.toLowerCase().endsWith('.fb2'));
    if (!fb2EntryName) {
      throw new Error('No .fb2 file found inside archive');
    }
    xmlBytes = unzipped[fb2EntryName];
  }

  const xmlText = decodeXmlBytes(xmlBytes);
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'application/xml');

  const titleInfo = getFirstByLocalName(doc, 'title-info');
  const title = extractText(titleInfo ? getFirstByLocalName(titleInfo, 'book-title') : null) || fallbackTitle;
  const lang = extractText(titleInfo ? getFirstByLocalName(titleInfo, 'lang') : null) || undefined;

  let author = '';
  if (titleInfo) {
    const authorEl = getFirstByLocalName(titleInfo, 'author');
    if (authorEl) {
      const parts = [
        extractText(getFirstByLocalName(authorEl, 'first-name')),
        extractText(getFirstByLocalName(authorEl, 'middle-name')),
        extractText(getFirstByLocalName(authorEl, 'last-name')),
      ].filter(Boolean);
      author = parts.join(' ') || extractText(getFirstByLocalName(authorEl, 'nickname'));
    }
  }

  const coverDataUrl = extractCover(doc, titleInfo);

  const bodies: Element[] = [];
  const rootEl = doc.documentElement;
  if (rootEl) {
    for (const child of Array.from(rootEl.children)) {
      if (child.localName.toLowerCase() === 'body') {
        const nameAttr = (child.getAttribute('name') || '').toLowerCase();
        if (nameAttr !== 'notes' && nameAttr !== 'comments') {
          bodies.push(child);
        }
      }
    }
  }

  const sections: ParsedSection[] = [];
  for (const body of bodies) {
    const directSections = getDirectChildrenByLocalName(body, 'section');
    if (directSections.length > 0) {
      for (const sec of directSections) {
        walkSection(sec, 1, sections);
      }
    } else {
      const paras = extractParagraphsFromElement(body);
      if (paras.length > 0) {
        sections.push({ paragraphs: paras });
      }
    }
  }

  const { tokens, chapters } = tokenizeSections(sections);

  return {
    title,
    author,
    format: 'fb2',
    language: lang,
    coverDataUrl,
    tokens,
    chapters,
  };
}

