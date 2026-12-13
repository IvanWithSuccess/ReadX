import { unzipSync } from 'fflate';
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
  'header',
  'footer',
  'aside',
  'main',
  'figure',
  'figcaption',
  'dt',
  'dd',
  'tr',
  'td',
  'th',
  'address',
  'hr',
]);

const SKIP_TAGS = new Set([
  'script',
  'style',
  'svg',
  'noscript',
  'head',
  'meta',
  'link',
  'template',
  'iframe',
  'audio',
  'video',
  'canvas',
  'math',
]);

function safeDecodeUri(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function normalizeZipPath(path: string): string {
  return path.replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}

function resolvePath(baseDir: string, relativeHref: string, decode = true): string {
  const withoutHash = relativeHref.split('#')[0].split('?')[0];
  const cleanHref = (decode ? safeDecodeUri(withoutHash) : withoutHash).replace(/\\/g, '/');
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

function decodeMarkupBytes(bytes: Uint8Array): string {
  const headSlice = bytes.slice(0, Math.min(bytes.length, 512));
  const asciiHead = new TextDecoder('latin1').decode(headSlice);
  const encMatch =
    asciiHead.match(/encoding=["']([^"']+)["']/i) ??
    asciiHead.match(/charset=["']?([a-z0-9_-]+)/i);

  if (encMatch) {
    const encoding = encMatch[1].trim().toLowerCase();
    if (encoding !== 'utf-8' && encoding !== 'utf8') {
      try {
        return new TextDecoder(encoding).decode(bytes);
      } catch {
        // Fallback below
      }
    }
  }
  return decodeTextBytes(bytes);
}

function buildZipIndex(files: Record<string, Uint8Array>): Map<string, Uint8Array> {
  const index = new Map<string, Uint8Array>();
  for (const [rawKey, data] of Object.entries(files)) {
    const norm = normalizeZipPath(rawKey);
    index.set(norm, data);
    index.set(norm.toLowerCase(), data);
    const decoded = safeDecodeUri(norm);
    if (decoded !== norm) {
      index.set(decoded, data);
      index.set(decoded.toLowerCase(), data);
    }
  }
  return index;
}

function findEntry(zipIndex: Map<string, Uint8Array>, targetPath: string): Uint8Array | undefined {
  const norm = normalizeZipPath(targetPath);
  return (
    zipIndex.get(norm) ??
    zipIndex.get(norm.toLowerCase()) ??
    zipIndex.get(safeDecodeUri(norm)) ??
    zipIndex.get(safeDecodeUri(norm).toLowerCase())
  );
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

function getFirstByLocalName(parent: Document | Element, localName: string): Element | null {
  const all = parent.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName.toLowerCase() === localName) {
      return all[i];
    }
  }
  return null;
}

function normalizeXmlDeclaration(raw: string): string {
  return raw.replace(
    /^\uFEFF?\s*<\?xml\s+version=['"]([^'"]+)['"](?:\s+encoding=['"]([^'"]+)['"])?([^?]*)\?>/i,
    (_, version: string, encoding: string | undefined, rest: string) =>
      encoding
        ? `<?xml version="${version}" encoding="${encoding}"${rest}?>`
        : `<?xml version="${version}"${rest}?>`,
  );
}

function parseXmlDocument(rawXml: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(normalizeXmlDeclaration(rawXml), 'application/xml');
}
function getEncryptedContentPaths(zipIndex: Map<string, Uint8Array>): Set<string> {
  const encrypted = new Set<string>();
  const encBytes = findEntry(zipIndex, 'META-INF/encryption.xml');
  if (!encBytes) return encrypted;

  const doc = parseXmlDocument(decodeMarkupBytes(encBytes));
  const encDatas = getAllByLocalName(doc, 'encrypteddata');

  for (const encData of encDatas) {
    const methodEl = getFirstByLocalName(encData, 'encryptionmethod');
    const algorithm = (methodEl?.getAttribute('Algorithm') ?? '').toLowerCase();
    // Ignore standard EPUB font obfuscation algorithms (fonts are not text)
    if (algorithm.includes('embedding') || algorithm.includes('adobe.com/pdf/enc#rc')) {
      continue;
    }
    const cipherRef = getFirstByLocalName(encData, 'cipherreference');
    const uri = cipherRef?.getAttribute('URI');
    if (uri) {
      const norm = normalizeZipPath(safeDecodeUri(uri)).toLowerCase();
      encrypted.add(norm);
    }
  }
  return encrypted;
}

function parseDocumentMarkup(rawMarkup: string): Document {
  const parser = new DOMParser();

  // Strip scripts upfront for safety and to prevent self-closing <script/> quirks
  const withoutScripts = normalizeXmlDeclaration(rawMarkup)
    .replace(/<script\b[^>]*\/>/gi, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '');

  // Try strict XHTML parsing first so self-closing <title/>, <div/>
  // never swallow the document body as they would in an HTML5 parser.
  const trimmed = withoutScripts.trimStart();
  if (trimmed.startsWith('<?xml') || trimmed.includes('xmlns="http://www.w3.org/1999/xhtml"')) {
    const xmlDoc = parser.parseFromString(withoutScripts, 'application/xhtml+xml');
    const hasParserError = getFirstByLocalName(xmlDoc, 'parsererror') !== null;
    const bodyEl = getFirstByLocalName(xmlDoc, 'body');
    if (!hasParserError && bodyEl) {
      return xmlDoc;
    }
  }

  // Fallback to HTML parser after expanding self-closing tags that break HTML5 parsing
  const sanitized = withoutScripts
    .replace(/<\?xml[\s\S]*?\?>/gi, '')
    .replace(/<(title|style)([^>]*)\/>/gi, '<$1$2></$1>');
  return parser.parseFromString(sanitized, 'text/html');
}

function isSkippedElement(el: Element): boolean {
  const tag = el.localName.toLowerCase();
  if (SKIP_TAGS.has(tag)) return true;
  if (el.hasAttribute('hidden')) return true;

  const role = (el.getAttribute('role') ?? '').toLowerCase();
  if (role === 'doc-pagebreak') return true;

  const epubType = (el.getAttribute('epub:type') ?? el.getAttributeNS('http://www.idpf.org/2007/ops', 'type') ?? '').toLowerCase();
  if (epubType.split(/\s+/).some((t) => t === 'pagebreak' || t === 'toc')) {
    return true;
  }

  // Skip EPUB 3 navigation lists inside spine files
  if (tag === 'nav' && (epubType.includes('toc') || epubType.includes('landmarks') || epubType.includes('page-list'))) {
    return true;
  }

  return false;
}

function parseTocMap(
  zipIndex: Map<string, Uint8Array>,
  opfDir: string,
  manifest: Map<string, { href: string; mediaType: string; properties: string }>,
  spineTocId: string | null,
): Map<string, string> {
  const tocMap = new Map<string, string>();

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
    const navBytes = findEntry(zipIndex, navPath);
    if (navBytes) {
      const navDir = getDirName(navPath);
      const navDoc = parseDocumentMarkup(decodeMarkupBytes(navBytes));
      const links = navDoc.querySelectorAll('nav a[href]');
      for (const link of Array.from(links)) {
        const href = link.getAttribute('href');
        const label = (link.textContent ?? '').replace(/\s+/g, ' ').trim();
        if (href && label) {
          const resolved = resolvePath(navDir, href).toLowerCase();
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
    const ncxBytes = findEntry(zipIndex, ncxPath);
    if (ncxBytes) {
      const ncxDir = getDirName(ncxPath);
      const ncxDoc = parseXmlDocument(decodeMarkupBytes(ncxBytes));
      const navPoints = getAllByLocalName(ncxDoc, 'navpoint');
      for (const el of navPoints) {
        const textEl = getFirstByLocalName(el, 'text');
        const contentEl = getFirstByLocalName(el, 'content');
        const label = (textEl?.textContent ?? '').replace(/\s+/g, ' ').trim();
        const src = contentEl?.getAttribute('src');
        if (label && src) {
          const resolved = resolvePath(ncxDir, src).toLowerCase();
          if (!tocMap.has(resolved)) {
            tocMap.set(resolved, label);
          }
        }
      }
    }
  }

  return tocMap;
}

/**
 * Recursively extracts ALL readable text from an EPUB XHTML/HTML body —
 * handling standard `<p>`, Calibre/FB2 `<div class="p">`, `<br/>` breaks,
 * tables, lists, blockquotes, and bare text nodes without missing or duplicating text.
 */
function extractSectionsFromMarkup(rawMarkup: string, tocTitle?: string): ParsedSection[] {
  const doc = parseDocumentMarkup(rawMarkup);
  const body = getFirstByLocalName(doc, 'body') ?? doc.documentElement;
  if (!body) return [];

  const sections: ParsedSection[] = [];
  let currentSection: ParsedSection = {
    title: tocTitle || undefined,
    level: 1,
    paragraphs: [],
  };
  let inlineBuffer = '';

  const flushInline = () => {
    const cleaned = inlineBuffer.replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
    inlineBuffer = '';
    if (cleaned) {
      currentSection.paragraphs.push(cleaned);
    }
  };

  const walk = (node: Node) => {
    // Text node (Node.TEXT_NODE === 3)
    if (node.nodeType === 3) {
      inlineBuffer += node.nodeValue ?? '';
      return;
    }

    // Element node (Node.ELEMENT_NODE === 1)
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (isSkippedElement(el)) return;

    const tag = el.localName.toLowerCase();

    if (tag === 'br') {
      flushInline();
      return;
    }

    if (BLOCK_TAGS.has(tag)) {
      flushInline();

      const headingMatch = tag.match(/^h([1-6])$/);
      if (headingMatch) {
        const headingText = (el.textContent ?? '').replace(/\u00A0/g, ' ').replace(/\s+/g, ' ').trim();
        if (headingText) {
          const rawLevel = Number(headingMatch[1]);
          const isRealHeading = rawLevel <= 3 && /[\p{L}\p{N}]/u.test(headingText);
          if (isRealHeading) {
            if (currentSection.paragraphs.length > 0) {
              sections.push(currentSection);
              currentSection = {
                title: headingText,
                level: rawLevel,
                paragraphs: [headingText],
              };
            } else {
              if (!currentSection.title) {
                currentSection.title = headingText;
                currentSection.level = rawLevel;
              }
              currentSection.paragraphs.push(headingText);
            }
          } else {
            currentSection.paragraphs.push(headingText);
          }
        }
        return;
      }

      for (const child of Array.from(el.childNodes)) {
        walk(child);
      }
      flushInline();
      return;
    }

    // Inline element: walk children cleanly
    for (const child of Array.from(el.childNodes)) {
      walk(child);
    }
  };

  for (const child of Array.from(body.childNodes)) {
    walk(child);
  }
  flushInline();

  if (currentSection.paragraphs.length > 0) {
    sections.push(currentSection);
  }

  return sections;
}

export function parseEpubBytes(bytes: Uint8Array, fallbackTitle: string): ParsedBook {
  const files = unzipSync(bytes);
  const zipIndex = buildZipIndex(files);

  // 1. Locate OPF via META-INF/container.xml
  const containerBytes = findEntry(zipIndex, 'META-INF/container.xml');
  if (!containerBytes) {
    throw new Error('Invalid EPUB: missing META-INF/container.xml');
  }

  const containerDoc = parseXmlDocument(decodeMarkupBytes(containerBytes));
  const rootfileEl = getFirstByLocalName(containerDoc, 'rootfile');
  const opfPath = rootfileEl?.getAttribute('full-path')?.trim();
  if (!opfPath) {
    throw new Error('Invalid EPUB: missing OPF rootfile path');
  }

  const opfBytes = findEntry(zipIndex, opfPath);
  if (!opfBytes) {
    throw new Error(`Invalid EPUB: missing OPF file at ${opfPath}`);
  }

  const opfDir = getDirName(opfPath);
  const opfDoc = parseXmlDocument(decodeMarkupBytes(opfBytes));
  const encryptedPaths = getEncryptedContentPaths(zipIndex);

  // 2. Metadata
  const titleEl = getFirstByLocalName(opfDoc, 'title');
  const creatorEls = getAllByLocalName(opfDoc, 'creator');
  const langEl = getFirstByLocalName(opfDoc, 'language');

  const title = (titleEl?.textContent ?? '').replace(/\s+/g, ' ').trim() || fallbackTitle;
  const author = creatorEls
    .map((el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(', ');
  const language = (langEl?.textContent ?? '').trim() || undefined;

  // 3. Manifest
  const manifest = new Map<string, { href: string; mediaType: string; properties: string }>();
  const manifestEl = getFirstByLocalName(opfDoc, 'manifest');
  if (manifestEl) {
    for (const item of getAllByLocalName(manifestEl, 'item')) {
      const id = item.getAttribute('id')?.trim();
      const href = item.getAttribute('href')?.trim();
      if (id && href) {
        manifest.set(id, {
          href,
          mediaType: (item.getAttribute('media-type') ?? '').trim(),
          properties: (item.getAttribute('properties') ?? '').trim(),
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
    for (const m of getAllByLocalName(opfDoc, 'meta')) {
      if (m.getAttribute('name') === 'cover') {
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
    const coverBytes = findEntry(zipIndex, coverPath);
    if (coverBytes && coverBytes.byteLength < 1_500_000) {
      coverDataUrl = `data:${coverItem.mediaType};base64,${bytesToBase64(coverBytes)}`;
    }
  }

  // 5. Spine + TOC
  const spineEl = getFirstByLocalName(opfDoc, 'spine');
  const spineTocId = spineEl?.getAttribute('toc') ?? null;
  const tocMap = parseTocMap(zipIndex, opfDir, manifest, spineTocId);

  const sections: ParsedSection[] = [];
  let encryptedSpineHits = 0;

  if (spineEl) {
    const itemrefs = getAllByLocalName(spineEl, 'itemref');
    const hasLinearItems = itemrefs.some((ref) => ref.getAttribute('linear') !== 'no');

    for (const itemref of itemrefs) {
      if (hasLinearItems && itemref.getAttribute('linear') === 'no') continue;
      const idref = itemref.getAttribute('idref')?.trim();
      if (!idref) continue;
      const item = manifest.get(idref);
      if (!item) continue;

      const resolvedDecoded = resolvePath(opfDir, item.href, true);
      const resolvedRaw = resolvePath(opfDir, item.href, false);

      if (
        encryptedPaths.has(resolvedDecoded.toLowerCase()) ||
        encryptedPaths.has(resolvedRaw.toLowerCase())
      ) {
        encryptedSpineHits += 1;
        continue;
      }

      const htmlBytes = findEntry(zipIndex, resolvedDecoded) ?? findEntry(zipIndex, resolvedRaw);
      if (!htmlBytes) continue;

      const htmlText = decodeMarkupBytes(htmlBytes);
      const tocTitle = tocMap.get(resolvedDecoded.toLowerCase()) ?? tocMap.get(resolvedRaw.toLowerCase());
      sections.push(...extractSectionsFromMarkup(htmlText, tocTitle));
    }
  }

  // If real book chapters in the spine are DRM-encrypted (even when cover/TOC/annotation
  // pages are left unencrypted), surface a clear DRM error instead of importing only metadata.
  if (encryptedSpineHits > 0) {
    throw new Error('DRM_PROTECTED');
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
