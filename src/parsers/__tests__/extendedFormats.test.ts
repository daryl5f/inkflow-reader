import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { parseCbzBook } from '../cbzParser';
import { parseDocxBook } from '../docxParser';
import { parseFb2Book } from '../fb2Parser';
import { parseHtmlBook } from '../htmlParser';
import { detectBookFormat } from '../index';
import { decompressPalmDoc } from '../mobiParser';
import { parseRtfBook } from '../rtfParser';
import { computeReadingBadges, estimateRemainingMinutes } from '../../utils/badges';
import { buildSampleReadingStats } from '../../utils/stats';

describe('Extended format parsers (DOCX, HTML, FB2, RTF, MOBI, CBZ)', () => {
  it('detects all 10 supported book and document extensions', () => {
    expect(detectBookFormat('a.txt')).toBe('txt');
    expect(detectBookFormat('a.epub')).toBe('epub');
    expect(detectBookFormat('a.pdf')).toBe('pdf');
    expect(detectBookFormat('a.md')).toBe('md');
    expect(detectBookFormat('a.docx')).toBe('docx');
    expect(detectBookFormat('a.mobi')).toBe('mobi');
    expect(detectBookFormat('a.azw')).toBe('mobi');
    expect(detectBookFormat('a.fb2')).toBe('fb2');
    expect(detectBookFormat('a.html')).toBe('html');
    expect(detectBookFormat('a.rtf')).toBe('rtf');
    expect(detectBookFormat('a.cbz')).toBe('cbz');
  });

  it('parses HTML documents into chapters by heading', () => {
    const html = `<html><head><title>网页长文</title><meta name="author" content="张三"/></head>
      <body><h1>第一章 开端</h1><p>第一段内容。</p><h2>第二章 展开</h2><blockquote>经典引文</blockquote></body></html>`;
    const parsed = parseHtmlBook(html, 'article.html');
    expect(parsed.title).toBe('网页长文');
    expect(parsed.author).toBe('张三');
    expect(parsed.chapters).toHaveLength(2);
    expect(parsed.chapters[1].blocks.some((b) => b.type === 'quote')).toBe(true);
  });

  it('parses real DOCX zip package with headings and body text', async () => {
    const zip = new JSZip();
    zip.file(
      'docProps/core.xml',
      `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">
        <dc:title>产品白皮书</dc:title>
        <dc:creator>墨韵团队</dc:creator>
      </cp:coreProperties>`
    );
    zip.file(
      'word/document.xml',
      `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
        <w:body>
          <w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>一、引言</w:t></w:r></w:p>
          <w:p><w:r><w:t>这是 Word 正文段落。</w:t></w:r></w:p>
          <w:p><w:pPr><w:pStyle w:val="Heading2"/></w:pPr><w:r><w:t>二、展望</w:t></w:r></w:p>
          <w:p><w:r><w:rPr><w:b/></w:rPr><w:t>未来已来。</w:t></w:r></w:p>
        </w:body>
      </w:document>`
    );
    const bytes = await zip.generateAsync({ type: 'uint8array' });
    const parsed = await parseDocxBook(bytes, 'spec.docx');
    expect(parsed.title).toBe('产品白皮书');
    expect(parsed.author).toBe('墨韵团队');
    expect(parsed.chapters).toHaveLength(2);
    expect(parsed.chapters[0].plainText).toContain('Word 正文段落');
  });

  it('parses FB2 XML ebook with cover binary and sections', () => {
    const fb2 = `<?xml version="1.0" encoding="utf-8"?>
<FictionBook xmlns="http://www.gribuser.ru/xml/fictionbook/2.0" xmlns:l="http://www.w3.org/1999/xlink">
  <description><title-info>
    <book-title>雪国手记</book-title>
    <author><first-name>川端</first-name><last-name>康成</last-name></author>
    <coverpage><image l:href="#cover.jpg"/></coverpage>
  </title-info></description>
  <body>
    <section><title><p>第一章</p></title><p>穿过县界长长的隧道，便是雪国。</p></section>
  </body>
  <binary id="cover.jpg" content-type="image/jpeg">/9j/4AAQ</binary>
</FictionBook>`;
    const parsed = parseFb2Book(fb2, 'snow.fb2');
    expect(parsed.title).toBe('雪国手记');
    expect(parsed.author).toBe('川端 康成');
    expect(parsed.coverImageUri).toContain('data:image/jpeg;base64,');
    expect(parsed.chapters[0].plainText).toContain('雪国');
  });

  it('parses RTF documents including Unicode escapes', () => {
    // \u20320? = 你, \u22909? = 好
    const rtf = `{\\rtf1\\ansi{\\fonttbl\\f0 Arial;}\\uc1 \\u20320?\\u22909?\\par Hello RTF world!}`;
    const parsed = parseRtfBook(rtf, 'note.rtf');
    expect(parsed.chapters[0].plainText).toContain('你好');
    expect(parsed.chapters[0].plainText).toContain('Hello RTF world!');
  });

  it('decompresses PalmDOC LZ77 byte sequences used by MOBI', () => {
    // Plain ASCII + space-compressed char (0xc0 | 'a' = 0xe1 -> ' a')
    const compressed = new Uint8Array([0x48, 0x69, 0x20 | 0xc0 | 0x21]);
    const out = decompressPalmDoc(compressed);
    expect(String.fromCharCode(...out)).toBe('Hi a');
  });

  it('parses CBZ comic archive into naturally ordered image pages', async () => {
    const zip = new JSZip();
    zip.file('page10.png', new Uint8Array([137, 80, 78, 71]));
    zip.file('page2.png', new Uint8Array([137, 80, 78, 71]));
    zip.file('page1.png', new Uint8Array([137, 80, 78, 71]));
    const bytes = await zip.generateAsync({ type: 'uint8array' });
    const parsed = await parseCbzBook(bytes, 'manga.cbz');
    expect(parsed.chapters).toHaveLength(3);
    expect(parsed.coverImageUri).toContain('data:image/png;base64,');
    expect(parsed.chapters[0].blocks[0].type).toBe('image');
  });
});

describe('Badges & remaining time', () => {
  it('computes reading badges and remaining minutes cleanly', () => {
    const stats = buildSampleReadingStats();
    const badges = computeReadingBadges([], [], stats, 'zh');
    expect(badges.length).toBe(6);
    expect(badges.some((b) => b.id === 'first-hour' && b.unlocked)).toBe(true);
    expect(estimateRemainingMinutes(1020)).toBe(3);
  });
});
