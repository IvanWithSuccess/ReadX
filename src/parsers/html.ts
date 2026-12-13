import { tokenizeSections } from '../core/tokenizer';
import type { ParsedBook, ParsedSection } from '../core/types';
import { decodeTextBytes } from './text';

const BLOCK_TAGS = new Set([
  'p',
  'div',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'li',
  'blockquote',
  'pre',
  'section',
  'article',
  'figure',
  'figcaption',
  'dt',
  'dd',
  'tr',
  'td',
  'th',
]);

const SKIP_TAGS = new Set([
  'script',
  'style',
  'svg',
  'noscript',
  'nav',
  'header',
  'footer',
  'aside',
  'form',
  'button',
  'iframe',
  'canvas',
  'template',
]);

export function parseHtmlBytes(bytes: Uint8Array, fallbackTitle: string): ParsedBook {
  const rawHtml = decodeTextBytes(bytes)
    .replace(/<script\b[^>]*\/>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '');

  const parser = new DOMParser();
  const doc = parser.parseFromString(rawHtml, 'text/html');

  const docTitle = (doc.querySelector('title')?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const authorMeta = (doc.querySelector('meta[name="author"]')?.getAttribute('content') ?? '').trim();

  // Prefer <article> or <main> if they hold substantial content
  const articleEl = doc.querySelector('article');
  const mainEl = doc.querySelector('main');
  const root =
    (articleEl && (articleEl.textContent?.trim().length ?? 0) > 200 ? articleEl : null) ??
    (mainEl && (mainEl.textContent?.trim().length ?? 0) > 200 ? mainEl : null) ??
    doc.body ??
    doc.documentElement;

  const sections: ParsedSection[] = [];
  let current: ParsedSection = { paragraphs: [] };
  let inlineBuffer = '';

  const flushInline = () => {
    const cleaned = inlineBuffer.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
    inlineBuffer = '';
    if (cleaned) current.paragraphs.push(cleaned);
  };

  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      inlineBuffer += node.nodeValue ?? '';
      return;
    }
    if (node.nodeType !== 1) return;

    const el = node as Element;
    const tag = el.localName.toLowerCase();
    if (SKIP_TAGS.has(tag) || el.hasAttribute('hidden')) return;

    if (tag === 'br') {
      flushInline();
      return;
    }

    if (BLOCK_TAGS.has(tag)) {
      flushInline();
      const headingMatch = tag.match(/^h([1-3])$/);
      if (headingMatch) {
        const text = (el.textContent ?? '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
        if (text && /[\p{L}\p{N}]/u.test(text)) {
          if (current.paragraphs.length > 0 || current.title) {
            sections.push(current);
          }
          current = {
            title: text,
            level: Number(headingMatch[1]),
            paragraphs: [text],
          };
        }
        return;
      }
      for (const child of Array.from(el.childNodes)) {
        walk(child);
      }
      flushInline();
      return;
    }

    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }
  };

  if (root) {
    for (const child of Array.from(root.childNodes)) {
      walk(child);
    }
    flushInline();
  }

  if (current.paragraphs.length > 0 || current.title) {
    sections.push(current);
  }

  const { tokens, chapters } = tokenizeSections(sections);

  return {
    title: docTitle || fallbackTitle,
    author: authorMeta,
    format: 'html',
    tokens,
    chapters,
  };
}

