import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { ACCEPTED_EXTENSIONS } from '../src/parsers';
import { parseDocxBytes } from '../src/parsers/docx';
import { parseEpubBytes } from '../src/parsers/epub';
import { parseFb2Bytes } from '../src/parsers/fb2';
import { parseHtmlBytes } from '../src/parsers/html';
import { extractPageParagraphs } from '../src/parsers/pdf';
import { parseRtfBytes } from '../src/parsers/rtf';
import { parseMarkdown, parsePlainText } from '../src/parsers/text';

describe('Book & document parsers', () => {
  it('parses Markdown with chapters and strips inline syntax', () => {
    const md = `# My Book\n\n## Chapter One\n\nHello **bold** [link](https://example.com) world!`;
    const book = parseMarkdown(md, 'Fallback');
    expect(book.title).toBe('My Book');
    expect(book.chapters.map((c) => c.title)).toEqual(['My Book', 'Chapter One']);
    expect(book.tokens.map((t) => t.text)).toContain('bold');
    expect(book.tokens.map((t) => t.text)).toContain('link');
  });

  it('detects chapters in plain TXT books', () => {
    const txt = `Глава 1\n\nНачало истории.\n\nГлава 2\n\nПродолжение истории.`;
    const book = parsePlainText(txt, 'Роман');
    expect(book.chapters.map((c) => c.title)).toEqual(['Глава 1', 'Глава 2']);
    expect(book.tokens.length).toBeGreaterThan(6);
  });

  it('parses FB2 and zipped FB2.ZIP archives with metadata and sections', () => {
    const fb2Xml = `<?xml version="1.0" encoding="utf-8"?>
      <FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0">
        <description>
          <title-info>
            <author><first-name>Лев</first-name><last-name>Толстой</last-name></author>
            <book-title>Тестовая книга</book-title>
            <lang>ru</lang>
          </title-info>
        </description>
        <body>
          <section>
            <title><p>Часть первая</p></title>
            <p>Первый абзац текста.</p>
          </section>
        </body>
      </FictionBook>`;

    const rawBytes = strToU8(fb2Xml);
    const parsedRaw = parseFb2Bytes(rawBytes, 'Fallback');
    expect(parsedRaw.title).toBe('Тестовая книга');
    expect(parsedRaw.author).toBe('Лев Толстой');
    expect(parsedRaw.chapters[0].title).toBe('Часть первая');

    const zippedBytes = zipSync({ 'book.fb2': rawBytes });
    const parsedZip = parseFb2Bytes(zippedBytes, 'Fallback');
    expect(parsedZip.title).toBe('Тестовая книга');
    expect(parsedZip.tokens.length).toBe(parsedRaw.tokens.length);
    expect(ACCEPTED_EXTENSIONS).toContain('.zip');
  });

  it('parses minimal valid EPUB archives with OPF, TOC, and spine XHTML', () => {
    const containerXml = `<?xml version="1.0"?>
      <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
        <rootfiles>
          <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
        </rootfiles>
      </container>`;

    const contentOpf = `<?xml version="1.0" encoding="utf-8"?>
      <package xmlns="http://www.idpf.org/2007/opf" version="3.0">
        <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
          <dc:title>Speed Reading Guide</dc:title>
          <dc:creator>Unline Author</dc:creator>
          <dc:language>en</dc:language>
        </metadata>
        <manifest>
          <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
          <item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
        </manifest>
        <spine>
          <itemref idref="ch1"/>
        </spine>
      </package>`;

    const navXhtml = `<!DOCTYPE html>
      <html><body><nav><ol><li><a href="ch1.xhtml">Introduction</a></li></ol></nav></body></html>`;

    const ch1Xhtml = `<!DOCTYPE html>
      <html><body><h1>Intro</h1><p>Fast reading is effortless.</p></body></html>`;

    const epubBytes = zipSync({
      'META-INF/container.xml': strToU8(containerXml),
      'OEBPS/content.opf': strToU8(contentOpf),
      'OEBPS/nav.xhtml': strToU8(navXhtml),
      'OEBPS/ch1.xhtml': strToU8(ch1Xhtml),
    });

    const parsed = parseEpubBytes(epubBytes, 'Fallback');
    expect(parsed.title).toBe('Speed Reading Guide');
    expect(parsed.author).toBe('Unline Author');
    expect(parsed.chapters[0].title).toBe('Introduction');
    expect(parsed.tokens.map((t) => t.text)).toContain('effortless.');
  });

  it('extracts div-based paragraphs, self-closing XHTML tags, and br breaks in real-world EPUBs', () => {
    const containerXml = `<?xml version="1.0"?>
      <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
        <rootfiles>
          <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
        </rootfiles>
      </container>`;

    const contentOpf = `<?xml version="1.0" encoding="utf-8"?>
      <package xmlns="http://www.idpf.org/2007/opf" version="2.0">
        <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
          <dc:title>Книга в div</dc:title>
        </metadata>
        <manifest>
          <item id="ch1" href="Text/ch1.xhtml" media-type="application/xhtml+xml"/>
        </manifest>
        <spine>
          <itemref idref="ch1"/>
        </spine>
      </package>`;

    const ch1Xhtml = `<?xml version="1.0" encoding="utf-8"?>
      <html xmlns="http://www.w3.org/1999/xhtml">
        <head><title/><script src="dummy.js"/></head>
        <body>
          <h1>Глава 1</h1>
          <div class="p"><span class="drop">Н</span>астоящий текст книги внутри тега div.</div>
          <div class="p">Второй абзац<br/>и новая строка.</div>
          <h2>Глава 2</h2>
          <div class="p">Продолжение истории.</div>
        </body>
      </html>`;

    const epubBytes = zipSync({
      'META-INF/container.xml': strToU8(containerXml),
      'OEBPS/content.opf': strToU8(contentOpf),
      'OEBPS/Text/ch1.xhtml': strToU8(ch1Xhtml),
    });

    const parsed = parseEpubBytes(epubBytes, 'Fallback');
    const words = parsed.tokens.map((t) => t.text);
    expect(words).toContain('Настоящий');
    expect(words).toContain('текст');
    expect(words).toContain('строка.');
    expect(words).toContain('Продолжение');
    expect(parsed.chapters.map((c) => c.title)).toEqual(['Глава 1', 'Глава 2']);
  });

  it('detects DRM-encrypted EPUB chapters even when annotation/TOC are unencrypted', () => {
    const containerXml = `<?xml version="1.0"?>
      <container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
        <rootfiles>
          <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
        </rootfiles>
      </container>`;

    const encryptionXml = `<?xml version="1.0" encoding="UTF-8"?>
      <encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container" xmlns:enc="http://www.w3.org/2001/04/xmlenc#">
        <enc:EncryptedData>
          <enc:EncryptionMethod Algorithm="http://www.w3.org/2001/04/xmlenc#aes128-cbc"/>
          <enc:CipherData><enc:CipherReference URI="OEBPS/ch1.xhtml"/></enc:CipherData>
        </enc:EncryptedData>
      </encryption>`;

    const contentOpf = `<?xml version="1.0" encoding="utf-8"?>
      <package xmlns="http://www.idpf.org/2007/opf" version="3.0">
        <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
          <dc:title>DRM Book</dc:title>
        </metadata>
        <manifest>
          <item id="ann" href="annotation.xhtml" media-type="application/xhtml+xml"/>
          <item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/>
        </manifest>
        <spine>
          <itemref idref="ann"/>
          <itemref idref="ch1"/>
        </spine>
      </package>`;

    const epubBytes = zipSync({
      'META-INF/container.xml': strToU8(containerXml),
      'META-INF/encryption.xml': strToU8(encryptionXml),
      'OEBPS/content.opf': strToU8(contentOpf),
      'OEBPS/annotation.xhtml': strToU8('<html><body><p>Аннотация книги</p></body></html>'),
      'OEBPS/ch1.xhtml': strToU8('encrypted-binary-garbage'),
    });

    expect(() => parseEpubBytes(epubBytes, 'DRM Book')).toThrow('DRM_PROTECTED');
  });

  it('parses DOCX files with metadata, Heading chapters, and skips deleted revisions', () => {
    const coreXml = `<?xml version="1.0" encoding="UTF-8"?>
      <cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
        xmlns:dc="http://purl.org/dc/elements/1.1/">
        <dc:title>Word Document</dc:title>
        <dc:creator>Ivan Petrov</dc:creator>
      </cp:coreProperties>`;

    const documentXml = `<?xml version="1.0" encoding="UTF-8"?>
      <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p>
            <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
            <w:r><w:t>Chapter One</w:t></w:r>
          </w:p>
          <w:p>
            <w:r><w:t>Hello </w:t></w:r>
            <w:del><w:r><w:delText>removed</w:delText></w:r></w:del>
            <w:r><w:t>Word reader!</w:t></w:r>
          </w:p>
          <w:p>
            <w:pPr><w:pStyle w:val="Heading2"/></w:pPr>
            <w:r><w:t>Details</w:t></w:r>
          </w:p>
          <w:p>
            <w:r><w:t>Second section body.</w:t></w:r>
          </w:p>
        </w:body>
      </w:document>`;

    const docxBytes = zipSync({
      'docProps/core.xml': strToU8(coreXml),
      'word/document.xml': strToU8(documentXml),
    });

    const parsed = parseDocxBytes(docxBytes, 'Fallback');
    expect(parsed.format).toBe('docx');
    expect(parsed.title).toBe('Word Document');
    expect(parsed.author).toBe('Ivan Petrov');
    expect(parsed.chapters.map((c) => c.title)).toEqual(['Chapter One', 'Details']);
    const words = parsed.tokens.map((t) => t.text);
    expect(words).toContain('Hello');
    expect(words).toContain('reader!');
    expect(words).not.toContain('removed');
  });

  it('reconstructs PDF page paragraphs, rejoins hyphenated wraps, and drops standalone page numbers', () => {
    const items = [
      { str: '12', height: 10, transform: [10, 0, 0, 10, 280, 780], hasEOL: true },
      { str: 'Быстрое скоро-', height: 12, transform: [12, 0, 0, 12, 50, 700], hasEOL: true },
      { str: 'чтение экономит время.', height: 12, transform: [12, 0, 0, 12, 50, 686], hasEOL: true },
      { str: 'Новый абзац начинается ниже.', height: 12, transform: [12, 0, 0, 12, 50, 650], hasEOL: true },
      { str: '- 12 -', height: 10, transform: [10, 0, 0, 10, 280, 40], hasEOL: true },
    ];

    const paragraphs = extractPageParagraphs(items);
    expect(paragraphs).toEqual([
      'Быстрое скорочтение экономит время.',
      'Новый абзац начинается ниже.',
    ]);
  });

  it('parses HTML articles while stripping navigation, footer, and scripts', () => {
    const html = `<!DOCTYPE html>
      <html>
        <head><title>Web Article</title><meta name="author" content="Jane Doe"><script>alert(1)</script></head>
        <body>
          <nav>Menu Home About</nav>
          <article>
            <h1>Main Section</h1>
            <p>Clean article content for focused speed reading without navigation noise.</p>
            <h2>Second Part</h2>
            <p>Another informative paragraph with enough words to qualify as the main article body.</p>
          </article>
          <footer>Copyright 2026</footer>
        </body>
      </html>`;

    const parsed = parseHtmlBytes(strToU8(html), 'Fallback');
    expect(parsed.format).toBe('html');
    expect(parsed.title).toBe('Web Article');
    expect(parsed.author).toBe('Jane Doe');
    expect(parsed.chapters.map((c) => c.title)).toEqual(['Main Section', 'Second Part']);
    const words = parsed.tokens.map((t) => t.text);
    expect(words).toContain('focused');
    expect(words).not.toContain('Menu');
    expect(words).not.toContain('Copyright');
  });

  it('parses RTF documents with Windows-1251 Cyrillic hex escapes and Unicode controls', () => {
    // Windows-1251 hex for "Привет" is cf f0 e8 e2 e5 f2
    const rtf = `{\\rtf1\\ansi\\ansicpg1251{\\fonttbl{\\f0 Times New Roman;}}
      \\'cf\\'f0\\'e8\\'e2\\'e5\\'f2 \\u1084?\\u1080?\\u1088?!\\par
      Second paragraph in RTF.}`;

    const parsed = parseRtfBytes(strToU8(rtf), 'RTF Note');
    expect(parsed.format).toBe('rtf');
    const words = parsed.tokens.map((t) => t.text);
    expect(words).toContain('Привет');
    expect(words).toContain('мир!');
    expect(words).toContain('RTF.');
    expect(words).not.toContain('Times');
  });

  it('exposes all supported book and document extensions in file picker accept list', () => {
    for (const ext of ['.pdf', '.docx', '.epub', '.fb2', '.zip', '.txt', '.md', '.html', '.rtf']) {
      expect(ACCEPTED_EXTENSIONS).toContain(ext);
    }
  });
});

