import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { parseEpubBytes } from '../src/parsers/epub';
import { parseFb2Bytes } from '../src/parsers/fb2';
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
          <dc:creator>ReadX Author</dc:creator>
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
    expect(parsed.author).toBe('ReadX Author');
    expect(parsed.chapters[0].title).toBe('Introduction');
    expect(parsed.tokens.map((t) => t.text)).toContain('effortless.');
  });
});

