import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';
import { base64ToBytes, bytesToBase64, decodeTextBytes } from '../encoding';
import { parseEpubBook } from '../epubParser';
import { parseBookFile } from '../index';
import { parseMarkdownBook } from '../markdownParser';
import { buildMinimalPdfBytes, parsePdfBook } from '../pdfParser';
import { searchInChapters } from '../search';
import { parseTxtBook } from '../txtParser';
import { buildGlobalBookPages, paginateChapterBlocks } from '../../utils/pagination';

describe('Encoding & Base64 utilities', () => {
  it('round-trips base64 bytes accurately', () => {
    const src = new Uint8Array([0, 1, 2, 127, 128, 254, 255, 42, 99]);
    const b64 = bytesToBase64(src);
    const decoded = base64ToBytes(b64);
    expect(Array.from(decoded)).toEqual(Array.from(src));
  });

  it('detects UTF-8 BOM and plain UTF-8', () => {
    const encoder = new TextEncoder();
    const content = encoder.encode('你好世界 Hello');
    const withBom = new Uint8Array([0xef, 0xbb, 0xbf, ...content]);
    const res = decodeTextBytes(withBom);
    expect(res.encoding).toBe('utf-8-bom');
    expect(res.text).toBe('你好世界 Hello');
  });

  it('decodes GBK bytes when input is not valid UTF-8', () => {
    // GBK bytes for "你好" -> C4 E3 BA C3
    const gbkBytes = new Uint8Array([0xc4, 0xe3, 0xba, 0xc3]);
    const res = decodeTextBytes(gbkBytes);
    expect(['gb18030', 'gbk']).toContain(res.encoding);
    expect(res.text).toBe('你好');
  });
});

describe('TXT parser', () => {
  it('detects author and splits Chinese chapters automatically', () => {
    const sample = `作者：沈听雨

序章 初遇
这是序章的内容。

第一章 风起
这是第一章第一段。
这是第一章第二段。

第二章 星图
这是第二章正文。`;

    const parsed = parseTxtBook(sample, '星图物语.txt');
    expect(parsed.title).toBe('星图物语');
    expect(parsed.author).toBe('沈听雨');
    expect(parsed.chapters.map((c) => c.title)).toEqual([
      '序章 初遇',
      '第一章 风起',
      '第二章 星图',
    ]);
    expect(parsed.totalWords).toBeGreaterThan(20);
  });

  it('auto-chunks chapterless long TXT files into multiple sections', () => {
    const longParagraph = '这是一段很长的测试文本用于验证自动分节功能。'.repeat(60);
    const sample = [longParagraph, longParagraph, longParagraph, longParagraph].join('\n\n');
    const parsed = parseTxtBook(sample, '长文无章节.txt');
    expect(parsed.chapters.length).toBeGreaterThan(1);
    expect(parsed.chapters[0].title).toBe('第 1 节');
  });
});

describe('Markdown parser', () => {
  it('splits chapters by headings and preserves quotes, lists, and code blocks', () => {
    const md = `# 架构指南

作者：测试作者

## 第一节 概览

这是一段包含 **加粗** 与 \`code\` 的段落。

> 这是一条引用。

- 列表项一
- 列表项二

\`\`\`ts
const x = 42;
\`\`\`

## 第二节 总结

收尾段落。`;

    const parsed = parseMarkdownBook(md, 'guide.md');
    expect(parsed.title).toBe('架构指南');
    expect(parsed.author).toBe('测试作者');
    expect(parsed.chapters.length).toBeGreaterThanOrEqual(2);
    const sec1 = parsed.chapters.find((c) => c.title === '第一节 概览');
    expect(sec1).toBeDefined();
    expect(sec1?.blocks.some((b) => b.type === 'quote')).toBe(true);
    expect(sec1?.blocks.some((b) => b.type === 'code')).toBe(true);
    expect(sec1?.blocks.some((b) => b.type === 'list_item')).toBe(true);
  });
});

describe('EPUB parser', () => {
  it('parses real EPUB archive with OPF metadata, cover image, TOC, and XHTML chapters', async () => {
    const zip = new JSZip();
    zip.file(
      'META-INF/container.xml',
      `<?xml version="1.0"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`
    );

    zip.file(
      'OEBPS/content.opf',
      `<?xml version="1.0" encoding="utf-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="2.0">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:title>测试电子书</dc:title>
    <dc:creator>林清远</dc:creator>
    <meta name="cover" content="cover-img"/>
  </metadata>
  <manifest>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="cover-img" href="cover.png" media-type="image/png"/>
    <item id="ch1" href="Text/ch1.xhtml" media-type="application/xhtml+xml"/>
    <item id="ch2" href="Text/ch2.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="ncx">
    <itemref idref="ch1"/>
    <itemref idref="ch2"/>
  </spine>
</package>`
    );

    zip.file(
      'OEBPS/toc.ncx',
      `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/">
  <navMap>
    <navPoint id="p1" playOrder="1">
      <navLabel><text>第一章 启程</text></navLabel>
      <content src="Text/ch1.xhtml"/>
    </navPoint>
    <navPoint id="p2" playOrder="2">
      <navLabel><text>第二章 抵达</text></navLabel>
      <content src="Text/ch2.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`
    );

    zip.file('OEBPS/cover.png', new Uint8Array([137, 80, 78, 71]));
    zip.file(
      'OEBPS/Text/ch1.xhtml',
      `<html><body><h1>第一章 启程</h1><p>清晨的港口笼罩在薄雾中。</p><blockquote>海风轻拂。</blockquote></body></html>`
    );
    zip.file(
      'OEBPS/Text/ch2.xhtml',
      `<html><body><h1>第二章 抵达</h1><p>灯塔在远方闪烁。</p></body></html>`
    );

    const epubBytes = await zip.generateAsync({ type: 'uint8array' });
    const parsed = await parseEpubBook(epubBytes, 'test.epub');

    expect(parsed.title).toBe('测试电子书');
    expect(parsed.author).toBe('林清远');
    expect(parsed.coverImageUri).toContain('data:image/png;base64,');
    expect(parsed.chapters).toHaveLength(2);
    expect(parsed.chapters[0].title).toBe('第一章 启程');
    expect(parsed.chapters[0].plainText).toContain('薄雾');
    expect(parsed.chapters[1].title).toBe('第二章 抵达');
  });
});

describe('PDF parser & unified dispatcher', () => {
  it('parses minimal PDF binary with title, author, page count, and extracted text', async () => {
    const pdfBytes = buildMinimalPdfBytes('Mobile Reader Spec', 'InkFlow', [
      ['Page One Title', 'Hello PDF world from InkFlow'],
      ['Page Two Title', 'Second page content here'],
    ]);

    const parsed = parsePdfBook(pdfBytes, 'spec.pdf');
    expect(parsed.title).toBe('Mobile Reader Spec');
    expect(parsed.author).toBe('InkFlow');
    expect(parsed.chapters).toHaveLength(2);
    expect(parsed.chapters[0].plainText).toContain('Hello PDF world');

    const dispatched = await parseBookFile({ fileName: 'spec.pdf', bytes: pdfBytes });
    expect(dispatched.book.format).toBe('pdf');
    expect(dispatched.content.pdfBase64).toBeTruthy();
  });
});

describe('Full-text search & pagination', () => {
  it('finds matching snippets across chapters', () => {
    const parsed = parseTxtBook(
      '第一章\n旧书店里有一盏温暖的铜制台灯。\n第二章\n雨夜里旧书店的门轻轻响了。',
      'book.txt'
    );
    const results = searchInChapters(parsed.chapters, '旧书店');
    expect(results).toHaveLength(2);
    expect(results[0].chapterIndex).toBe(0);
    expect(results[1].chapterIndex).toBe(1);
  });

  it('paginates chapter blocks cleanly with lossless paragraph splitting for mobile viewport', () => {
    const blocks = Array.from({ length: 18 }, (_, i) => ({
      type: 'paragraph' as const,
      text: `第 ${i + 1} 段测试内容，用于验证移动端翻页模式的分页切分效果。`.repeat(3),
    }));
    const pages = paginateChapterBlocks(blocks, 390, 740, 18, 1.8, 14, 22);
    expect(pages.length).toBeGreaterThan(1);

    const reconstructed = new Map<number, string>();
    for (const page of pages) {
      for (const item of page) {
        const chunk = item.textOverride ?? (item.block.type === 'paragraph' ? item.block.text : '');
        reconstructed.set(item.blockIndex, (reconstructed.get(item.blockIndex) ?? '') + chunk);
      }
    }
    expect(reconstructed.size).toBe(blocks.length);
    blocks.forEach((b, idx) => {
      expect(reconstructed.get(idx)).toBe(b.text);
    });
  });

  it('builds continuous global pages across multiple chapters and splits extra-long paragraphs', () => {
    const longPara = '窗外细雨绵绵，旧书店的铜制台灯映照着泛黄的书页。'.repeat(45);
    const chapters = [
      {
        id: 'ch-0',
        index: 0,
        title: '第一章 雨夜',
        blocks: [
          { type: 'heading' as const, level: 1 as const, text: '第一章 雨夜' },
          { type: 'paragraph' as const, text: longPara },
        ],
        plainText: longPara,
        wordCount: longPara.length,
      },
      {
        id: 'ch-1',
        index: 1,
        title: '第二章 星图',
        blocks: [
          { type: 'heading' as const, level: 1 as const, text: '第二章 星图' },
          { type: 'paragraph' as const, text: '第二章正文简短段落。' },
        ],
        plainText: '第二章正文简短段落。',
        wordCount: 10,
      },
    ];

    const globalPages = buildGlobalBookPages(chapters, 390, 760, 18, 1.8, 14, 22, true);
    expect(globalPages.length).toBeGreaterThanOrEqual(3);
    expect(globalPages.map((p) => p.globalIndex)).toEqual(
      globalPages.map((_, i) => i)
    );
    expect(globalPages[0].chapterIndex).toBe(0);
    expect(globalPages[globalPages.length - 1].chapterIndex).toBe(1);

    const ch0Text = globalPages
      .filter((p) => p.chapterIndex === 0)
      .flatMap((p) => p.items)
      .filter((it) => it.blockIndex === 1)
      .map((it) => it.textOverride ?? (it.block.type === 'paragraph' ? it.block.text : ''))
      .join('');
    expect(ch0Text).toBe(longPara);
  });

  it('fills mobile pages densely (~90%+) and avoids starting split pages with orphan closing punctuation', () => {
    const samplePara =
      '深秋的傍晚来得格外早，巷口那盏暖黄色的路灯刚亮起来，旧书店的木门便发出一声悠长的吱呀轻响。细雨顺着青灰色的屋檐滴落，在石板路上敲出细碎而有节奏的声响。';
    const blocks = Array.from({ length: 12 }, () => ({
      type: 'paragraph' as const,
      text: samplePara,
    }));
    const pages = paginateChapterBlocks(blocks, 390, 770, 18, 1.65, 10, 16, true, true);
    // Page 1 of short indented paragraphs should pack 22+ full lines (~370+ Chinese chars)
    const firstPageChars = pages[0]
      .map((it) => it.textOverride ?? (it.block.type === 'paragraph' ? it.block.text : ''))
      .join('').length;
    expect(firstPageChars).toBeGreaterThanOrEqual(360);

    // Continuation slices should not begin with orphan Chinese closing punctuation
    const forbiddenStart = new Set(['，', '。', '！', '？', '；', '：', '、', '”', '’', '）', '》']);
    for (let p = 1; p < pages.length; p += 1) {
      const firstItem = pages[p][0];
      if (firstItem?.isContinuation && firstItem.textOverride) {
        expect(forbiddenStart.has(firstItem.textOverride[0])).toBe(false);
      }
    }
  });
});
