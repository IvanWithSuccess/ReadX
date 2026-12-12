import { unzipSync } from 'fflate';
import { tokenizeSections } from '../core/tokenizer';
import type { ParsedBook, ParsedSection } from '../core/types';

function resolvePath(baseDir: string, relativeHref: string): string {
  const cleanHref = decodeURIComponent(relativeHref.split('#')[0]).replace(/\\/g, '/');
  if (cleanHref.startsWith('/')) return cleanHref.slice(1);
  const stack = baseDir ? baseDir.split('/').filter(Boolean) : [];
  for (const part of cleanHref.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return stack.join('/');
}

function getDirName(path: string): string {
  const idx = path.lastIndexOf('/');
  return idx === -1 ? '' : path.slice(0, idx);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function findEntry(files: Record<string, Uint8Array>, targetPath: string): Uint8Array | undefined {
  if (files[targetPath]) return files[targetPath];
  const lower = targetPath.toLowerCase();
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

function parseTocMap(
  files: Record<string, Uint8Array>,
  opfDir: string,
  manifest: Map<string, { href: string; mediaType: string; properties: string }>,
  spineTocId: string | null,
): Map<string, string> {
  const tocMap = new Map<string, string>();
  const parser = new DOMParser();
  const decoder = new TextDecoder('utf-8');

  // 1. Try EPUB 3 nav document
  let navItem: { href: string } | undefined;
  for (const item of manifest.values()) {
    if (item.properties.split(/\s+/).includes('nav')) {
      navItem = item;
      break;
    }
  }

  if (navItem) {
    const navPath = resolvePath(opfDir, navItem.href);
    const navBytes = findEntry(files, navPath);
    if (navBytes) {
      const navDir = getDirName(navPath);
      const navDoc = parser.parseFromString(decoder.decode(navBytes), 'text/html');
      const links = navDoc.querySelectorAll('nav a[href]');
      for (const link of Array.from(links)) {
        const href = link.getAttribute('href');
        const label = (link.textContent ?? '').replace(/\s+/g, ' ').trim();
        if (href && label) {
          const resolved = resolvePath(navDir, href);
          if (!tocMap.has(resolved)) {
            tocMap.set(resolved, label);
          }
        }
      }
      if (tocMap.size > 0) return tocMap;
    }
  }

  // 2. Fallback to EPUB 2 toc.ncx
  const ncxItem =
    (spineTocId ? manifest.get(spineTocId) : undefined) ??
    Array.from(manifest.values()).find((i) => i.mediaType === 'application/x-dtbncx+xml');

  if (ncxItem) {
    const ncxPath = resolvePath(opfDir, ncxItem.href);
    const ncxBytes = findEntry(files, ncxPath);
    if (ncxBytes) {
      const ncxDir = getDirName(ncxPath);
      const ncxDoc = parser.parseFromString(decoder.decode(ncxBytes), 'application/xml');
      const navPoints = ncxDoc.getElementsByTagName('*');
      for (let i = 0; i < navPoints.length; i++) {
        const el = navPoints[i];
        if (el.localName.toLowerCase() !== 'navpoint') continue;
        const textEl = getFirstByLocalName(el, 'text');
        const contentEl = getFirstByLocalName(el, 'content');
        const label = (textEl?.textContent ?? '').replace(/\s+/g, ' ').trim();
        const src = contentEl?.getAttribute('src');
        if (label && src) {
          const resolved = resolvePath(ncxDir, src);
          if (!tocMap.has(resolved)) {
            tocMap.set(resolved, label);
          }
        }
      }
    }
  }

  return tocMap;
}

function extractSectionsFromHtml(html: string, tocTitle?: string): ParsedSection[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  // Remove non-readable elements
  for (const el of Array.from(doc.querySelectorAll('script, style, svg, noscript, nav[epub\\:type="toc"]'))) {
    el.remove();
  }

  const body = doc.body ?? doc.documentElement;
  if (!body) return [];

  const blocks = body.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, pre');
  const paragraphs: string[] = [];
  let detectedHeading = '';

  if (blocks.length > 0) {
    for (const block of Array.from(blocks)) {
      // Skip nested block elements already captured by an inner block
      if (block.tagName === 'BLOCKQUOTE' && block.querySelector('p')) continue;
      if (block.tagName === 'LI' && block.querySelector('p')) continue;

      const text = (block.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (!text) continue;

      if (!detectedHeading && /^H[1-3]$/.test(block.tagName)) {
        detectedHeading = text;
      }
      paragraphs.push(text);
    }
  } else {
    const raw = (body.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (raw) paragraphs.push(raw);
  }

  if (paragraphs.length === 0) return [];

  return [
    {
      title: tocTitle || detectedHeading || undefined,
      level: 1,
      paragraphs,
    },
  ];
}

export function parseEpubBytes(bytes: Uint8Array, fallbackTitle: string): ParsedBook {
  const files = unzipSync(bytes);
  const decoder = new TextDecoder('utf-8');
  const parser = new DOMParser();

  // 1. Locate OPF via META-INF/container.xml
  const containerBytes = findEntry(files, 'META-INF/container.xml');
  if (!containerBytes) {
    throw new Error('Invalid EPUB: missing META-INF/container.xml');
  }

  const containerDoc = parser.parseFromString(decoder.decode(containerBytes), 'application/xml');
  const rootfileEl = getFirstByLocalName(containerDoc, 'rootfile');
  const opfPath = rootfileEl?.getAttribute('full-path');
  if (!opfPath) {
    throw new Error('Invalid EPUB: missing OPF rootfile path');
  }

  const opfBytes = findEntry(files, opfPath);
  if (!opfBytes) {
    throw new Error(`Invalid EPUB: missing OPF file at ${opfPath}`);
  }

  const opfDir = getDirName(opfPath);
  const opfDoc = parser.parseFromString(decoder.decode(opfBytes), 'application/xml');

  // 2. Metadata
  const titleEl = getFirstByLocalName(opfDoc, 'title');
  const creatorEl = getFirstByLocalName(opfDoc, 'creator');
  const langEl = getFirstByLocalName(opfDoc, 'language');

  const title = (titleEl?.textContent ?? '').replace(/\s+/g, ' ').trim() || fallbackTitle;
  const author = (creatorEl?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const language = (langEl?.textContent ?? '').trim() || undefined;

  // 3. Manifest
  const manifest = new Map<string, { href: string; mediaType: string; properties: string }>();
  const manifestEl = getFirstByLocalName(opfDoc, 'manifest');
  if (manifestEl) {
    for (const item of Array.from(manifestEl.children)) {
      if (item.localName.toLowerCase() !== 'item') continue;
      const id = item.getAttribute('id');
      const href = item.getAttribute('href');
      if (id && href) {
        manifest.set(id, {
          href,
          mediaType: item.getAttribute('media-type') ?? '',
          properties: item.getAttribute('properties') ?? '',
        });
      }
    }
  }

  // 4. Cover image
  let coverDataUrl: string | undefined;
  let coverItem = Array.from(manifest.values()).find((item) =>
    item.properties.split(/\s+/).includes('cover-image'),
  );
  if (!coverItem) {
    const metas = opfDoc.getElementsByTagName('*');
    for (let i = 0; i < metas.length; i++) {
      const m = metas[i];
      if (m.localName.toLowerCase() === 'meta' && m.getAttribute('name') === 'cover') {
        const coverId = m.getAttribute('content');
        if (coverId && manifest.has(coverId)) {
          coverItem = manifest.get(coverId);
          break;
        }
      }
    }
  }
  if (coverItem && coverItem.mediaType.startsWith('image/')) {
    const coverPath = resolvePath(opfDir, coverItem.href);
    const coverBytes = findEntry(files, coverPath);
    if (coverBytes && coverBytes.byteLength < 1_500_000) {
      coverDataUrl = `data:${coverItem.mediaType};base64,${bytesToBase64(coverBytes)}`;
    }
  }

  // 5. Spine + TOC
  const spineEl = getFirstByLocalName(opfDoc, 'spine');
  const spineTocId = spineEl?.getAttribute('toc') ?? null;
  const tocMap = parseTocMap(files, opfDir, manifest, spineTocId);

  const sections: ParsedSection[] = [];
  if (spineEl) {
    for (const itemref of Array.from(spineEl.children)) {
      if (itemref.localName.toLowerCase() !== 'itemref') continue;
      if (itemref.getAttribute('linear') === 'no') continue;
      const idref = itemref.getAttribute('idref');
      if (!idref) continue;
      const item = manifest.get(idref);
      if (!item) continue;

      const filePath = resolvePath(opfDir, item.href);
      const htmlBytes = findEntry(files, filePath);
      if (!htmlBytes) continue;

      const htmlText = decoder.decode(htmlBytes);
      const tocTitle = tocMap.get(filePath);
      sections.push(...extractSectionsFromHtml(htmlText, tocTitle));
    }
  }

  const { tokens, chapters } = tokenizeSections(sections);

  return {
    title,
    author,
    format: 'epub',
    language,
    coverDataUrl,
    tokens,
    chapters,
  };
}

