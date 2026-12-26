import JSZip from 'jszip';
import { XMLParser } from 'fast-xml-parser';
import { Chapter, ContentBlock, TextRun } from '../types/book';
import { countReadableWords } from './encoding';
import { ParsedBookResult } from './txtParser';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  removeNSPrefix: true,
  trimValues: false,
});

function ensureArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function extractTextFromRun(r: Record<string, unknown>): TextRun | null {
  const tNodes = ensureArray(r.t);
  const parts: string[] = [];
  for (const t of tNodes) {
    if (typeof t === 'string' || typeof t === 'number') {
      parts.push(String(t));
    } else if (t && typeof t === 'object') {
      const txt = (t as Record<string, unknown>)['#text'];
      if (typeof txt === 'string' || typeof txt === 'number') {
        parts.push(String(txt));
      }
    }
  }
  if (r.tab !== undefined) parts.push('  ');
  const text = parts.join('');
  if (!text) return null;

  const rPr = r.rPr as Record<string, unknown> | undefined;
  const bold = rPr?.b !== undefined && rPr?.b !== 'false' && rPr?.b !== '0';
  const italic = rPr?.i !== undefined && rPr?.i !== 'false' && rPr?.i !== '0';
  return { text, bold: bold || undefined, italic: italic || undefined };
}

function detectHeadingLevel(pPr: Record<string, unknown> | undefined): 1 | 2 | 3 | null {
  const pStyle = pPr?.pStyle as Record<string, unknown> | undefined;
  const styleVal = String(pStyle?.['@_val'] ?? '').toLowerCase();
  if (!styleVal) return null;
  if (styleVal === 'title' || styleVal === 'heading1' || styleVal === '1' || styleVal.includes('标题 1')) {
    return 1;
  }
  if (styleVal === 'subtitle' || styleVal === 'heading2' || styleVal === '2' || styleVal.includes('标题 2')) {
    return 2;
  }
  if (styleVal.startsWith('heading') || styleVal === '3' || styleVal.includes('标题')) {
    return 3;
  }
  return null;
}

function finalizeChapter(index: number, title: string, blocks: ContentBlock[]): Chapter {
  const plainText = blocks
    .map((b) => (b.type === 'divider' || b.type === 'image' ? '' : b.text))
    .filter(Boolean)
    .join('\n');
  return {
    id: `docx-ch-${index}`,
    index,
    title,
    blocks,
    plainText,
    wordCount: countReadableWords(plainText),
  };
}

export async function parseDocxBook(bytes: Uint8Array, fileName: string): Promise<ParsedBookResult> {
  const zip = await JSZip.loadAsync(bytes);
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) {
    throw new Error('无效的 DOCX 文件：未找到 word/document.xml');
  }

  const fallbackTitle = fileName.replace(/\.[^/.]+$/, '').trim() || 'Word 文档';
  let title = fallbackTitle;
  let author = 'Word 文档';

  const coreEntry = zip.file('docProps/core.xml');
  if (coreEntry) {
    try {
      const coreXml = await coreEntry.async('text');
      const coreObj = xmlParser.parse(coreXml);
      const props = coreObj?.coreProperties ?? {};
      if (typeof props.title === 'string' && props.title.trim()) {
        title = props.title.trim();
      }
      if (typeof props.creator === 'string' && props.creator.trim()) {
        author = props.creator.trim();
      }
    } catch {
      // Ignore metadata errors
    }
  }

  const docXml = await docEntry.async('text');
  const docObj = xmlParser.parse(docXml);
  const body = docObj?.document?.body ?? {};
  const paragraphs = ensureArray(body.p) as Record<string, unknown>[];

  const rawChapters: { title: string; blocks: ContentBlock[] }[] = [];
  let currentTitle = title;
  let currentBlocks: ContentBlock[] = [];

  const pushChapter = () => {
    if (currentBlocks.length > 0) {
      rawChapters.push({ title: currentTitle, blocks: currentBlocks });
      currentBlocks = [];
    }
  };

  for (const p of paragraphs) {
    const pPr = p.pPr as Record<string, unknown> | undefined;
    const runs: TextRun[] = [];
    for (const r of ensureArray(p.r) as Record<string, unknown>[]) {
      const parsedRun = extractTextFromRun(r);
      if (parsedRun) runs.push(parsedRun);
    }

    const fullText = runs.map((r) => r.text).join('').trim();
    if (!fullText) continue;

    const headingLevel = detectHeadingLevel(pPr);
    if (headingLevel === 1 || headingLevel === 2) {
      if (currentBlocks.length > 0) {
        pushChapter();
      }
      currentTitle = fullText;
      currentBlocks.push({ type: 'heading', level: headingLevel, text: fullText });
      continue;
    }

    if (headingLevel === 3) {
      currentBlocks.push({ type: 'heading', level: 3, text: fullText });
      continue;
    }

    if (pPr?.numPr) {
      currentBlocks.push({ type: 'list_item', text: fullText });
      continue;
    }

    const hasStyling = runs.some((r) => r.bold || r.italic);
    currentBlocks.push({
      type: 'paragraph',
      text: fullText,
      runs: hasStyling ? runs : undefined,
    });
  }

  pushChapter();

  const chapters =
    rawChapters.length > 0
      ? rawChapters.map((c, idx) => finalizeChapter(idx, c.title, c.blocks))
      : [
          finalizeChapter(0, title, [
            { type: 'paragraph', text: '（该 DOCX 文档未解析到正文文本）' },
          ]),
        ];

  const totalWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    title,
    author,
    chapters,
    totalWords,
  };
}
