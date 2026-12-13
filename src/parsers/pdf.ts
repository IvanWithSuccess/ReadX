import { tokenizeSections } from '../core/tokenizer';
import type { ParsedBook, ParsedSection } from '../core/types';

interface PdfTextItemLike {
  str?: string;
  hasEOL?: boolean;
  height?: number;
  transform?: number[];
}

interface PdfOutlineItemLike {
  title?: string;
  dest?: string | unknown[] | null;
  items?: PdfOutlineItemLike[];
}

const STANDALONE_PAGE_NUM_RE = /^[-–—\s]*\d{1,4}[-–—\s]*$/;
const HYPHEN_END_RE = /([\p{L}])[-‐‑]$/u;
const LOWER_START_RE = /^[\p{Ll}]/u;

/**
 * Reconstructs clean paragraphs from PDF.js text items on a single page,
 * rejoining hyphenated line-wraps and filtering isolated top/bottom page numbers.
 */
export function extractPageParagraphs(items: PdfTextItemLike[]): string[] {
  const lines: Array<{ text: string; y: number; height: number }> = [];
  let currentLineText = '';
  let currentY: number | null = null;
  let currentHeight = 12;

  const flushLine = () => {
    const cleaned = currentLineText.replace(/\s+/g, ' ').trim();
    if (cleaned) {
      lines.push({
        text: cleaned,
        y: currentY ?? 0,
        height: Math.max(currentHeight, 8),
      });
    }
    currentLineText = '';
  };

  for (const item of items) {
    const str = item.str ?? '';
    const y: number | null =
      Array.isArray(item.transform) && typeof item.transform[5] === 'number'
        ? item.transform[5]
        : currentY;
    const h =
      typeof item.height === 'number' && item.height > 0
        ? item.height
        : Array.isArray(item.transform) && typeof item.transform[0] === 'number'
          ? Math.abs(item.transform[0]) || 12
          : currentHeight;

    if (currentY !== null && y !== null && Math.abs(y - currentY) > Math.max(currentHeight, h) * 0.55) {
      flushLine();
    }

    if (currentLineText.length === 0) {
      currentY = y;
      currentHeight = h;
    }

    if (str) {
      if (currentLineText && !currentLineText.endsWith(' ') && !str.startsWith(' ')) {
        // Preserve natural spacing between separate text runs when PDF omits trailing space
        currentLineText += ' ';
      }
      currentLineText += str;
    }

    if (item.hasEOL) {
      flushLine();
      currentY = null;
    }
  }
  flushLine();

  if (lines.length === 0) return [];

  // Strip isolated header/footer page numbers on first/last line of the page
  if (lines.length > 1 && STANDALONE_PAGE_NUM_RE.test(lines[0].text)) {
    lines.shift();
  }
  if (lines.length > 1 && STANDALONE_PAGE_NUM_RE.test(lines[lines.length - 1].text)) {
    lines.pop();
  }

  // Merge wrapped lines into paragraphs based on vertical gap & de-hyphenation
  const paragraphs: string[] = [];
  let buffer = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prev = i > 0 ? lines[i - 1] : null;
    const verticalGap = prev ? Math.abs(prev.y - line.y) : 0;
    const lineH = Math.max(prev?.height ?? line.height, 10);
    const isNewParagraph = prev !== null && verticalGap > lineH * 1.55;

    if (isNewParagraph && buffer) {
      paragraphs.push(buffer.trim());
      buffer = line.text;
    } else if (!buffer) {
      buffer = line.text;
    } else if (HYPHEN_END_RE.test(buffer) && LOWER_START_RE.test(line.text)) {
      // Rejoin words broken across line wraps (e.g. "скоро-" + "чтение" -> "скорочтение")
      buffer = buffer.replace(/[-‐‑]$/, '') + line.text;
    } else {
      buffer += ` ${line.text}`;
    }
  }

  if (buffer.trim()) {
    paragraphs.push(buffer.trim());
  }

  return paragraphs;
}

let workerConfigured = false;

export async function parsePdfBytes(bytes: Uint8Array, fallbackTitle: string): Promise<ParsedBook> {
  // Lazy-load PDF.js and its bundled offline worker only when a user opens a PDF
  const pdfjs = await import('pdfjs-dist');
  if (!workerConfigured) {
    const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc = workerModule.default;
    workerConfigured = true;
  }

  const loadingTask = pdfjs.getDocument({
    data: bytes.slice(),
    useSystemFonts: true,
  });

  const pdf = await loadingTask.promise;

  try {
    // 1. Metadata
    let title = fallbackTitle;
    let author = '';
    try {
      const meta = await pdf.getMetadata();
      const info = meta.info as Record<string, unknown> | undefined;
      if (typeof info?.Title === 'string' && info.Title.trim()) {
        title = info.Title.trim();
      }
      if (typeof info?.Author === 'string' && info.Author.trim()) {
        author = info.Author.trim();
      }
    } catch {
      // Ignore metadata errors
    }

    // 2. Outline (bookmarks / TOC) -> map pageNumber (1-based) to chapter entries
    const pageOutlineMap = new Map<number, { title: string; level: number }>();
    try {
      const outline = (await pdf.getOutline()) as PdfOutlineItemLike[] | null;
      const walkOutline = async (items: PdfOutlineItemLike[], level: number) => {
        for (const item of items) {
          const label = (item.title ?? '').replace(/\s+/g, ' ').trim();
          if (label && item.dest) {
            try {
              const destArray =
                typeof item.dest === 'string' ? await pdf.getDestination(item.dest) : item.dest;
              if (Array.isArray(destArray) && destArray[0]) {
                const pageIndex = await pdf.getPageIndex(destArray[0] as never);
                const pageNum = pageIndex + 1;
                if (!pageOutlineMap.has(pageNum)) {
                  pageOutlineMap.set(pageNum, { title: label, level: Math.min(level, 3) });
                }
              }
            } catch {
              // Skip unresolvable outline destination
            }
          }
          if (Array.isArray(item.items) && item.items.length > 0) {
            await walkOutline(item.items, level + 1);
          }
        }
      };
      if (Array.isArray(outline)) {
        await walkOutline(outline, 1);
      }
    } catch {
      // Ignore outline parsing issues
    }

    // 3. Extract text page by page
    const sections: ParsedSection[] = [];
    let currentSection: ParsedSection = { paragraphs: [] };

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const textContent = await page.getTextContent();
      const pageParagraphs = extractPageParagraphs(textContent.items as PdfTextItemLike[]);

      const outlineEntry = pageOutlineMap.get(pageNum);
      if (outlineEntry) {
        if (currentSection.paragraphs.length > 0 || currentSection.title) {
          sections.push(currentSection);
        }
        currentSection = {
          title: outlineEntry.title,
          level: outlineEntry.level,
          paragraphs: [...pageParagraphs],
        };
      } else if (pageParagraphs.length > 0) {
        currentSection.paragraphs.push(...pageParagraphs);
      }
    }

    if (currentSection.paragraphs.length > 0 || currentSection.title) {
      sections.push(currentSection);
    }

    const { tokens, chapters } = tokenizeSections(sections);

    if (tokens.length === 0) {
      throw new Error('SCANNED_PDF');
    }

    return {
      title,
      author,
      format: 'pdf',
      tokens,
      chapters,
    };
  } finally {
    await loadingTask.destroy();
  }
}
