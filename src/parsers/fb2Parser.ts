import { XMLParser } from 'fast-xml-parser';
import { Chapter, ContentBlock } from '../types/book';
import { countReadableWords } from './encoding';
import { ParsedBookResult } from './txtParser';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  removeNSPrefix: true,
});

function ensureArray<T>(val: T | T[] | undefined | null): T[] {
  if (val === undefined || val === null) return [];
  return Array.isArray(val) ? val : [val];
}

function flattenText(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node).trim();
  if (Array.isArray(node)) {
    return node.map(flattenText).filter(Boolean).join(' ');
  }
  if (node && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (obj['#text'] !== undefined) return String(obj['#text']).trim();
    return Object.entries(obj)
      .filter(([k]) => !k.startsWith('@_'))
      .map(([, v]) => flattenText(v))
      .filter(Boolean)
      .join(' ');
  }
  return '';
}

function parseSectionBlocks(section: Record<string, unknown>, out: { title: string; blocks: ContentBlock[] }[], defaultTitle: string) {
  const titleText = flattenText(section.title) || defaultTitle;
  const blocks: ContentBlock[] = [];

  if (titleText) {
    blocks.push({ type: 'heading', level: 2, text: titleText });
  }

  for (const ep of ensureArray(section.epigraph)) {
    const text = flattenText(ep);
    if (text) blocks.push({ type: 'quote', text });
  }

  for (const cite of ensureArray(section.cite)) {
    const text = flattenText(cite);
    if (text) blocks.push({ type: 'quote', text });
  }

  for (const p of ensureArray(section.p)) {
    const text = flattenText(p);
    if (text) blocks.push({ type: 'paragraph', text });
  }

  for (const poem of ensureArray(section.poem)) {
    const text = flattenText(poem);
    if (text) blocks.push({ type: 'quote', text });
  }

  if (blocks.length > 0) {
    out.push({ title: titleText, blocks });
  }

  const subSections = ensureArray(section.section) as Record<string, unknown>[];
  subSections.forEach((sub, idx) => {
    parseSectionBlocks(sub, out, `第 ${out.length + idx + 1} 节`);
  });
}

export function parseFb2Book(rawXml: string, fileName: string): ParsedBookResult {
  const parsed = xmlParser.parse(rawXml);
  const fb = parsed?.FictionBook ?? {};
  const titleInfo = fb?.description?.['title-info'] ?? {};

  const fallbackTitle = fileName.replace(/\.[^/.]+$/, '').trim() || 'FB2 电子书';
  const title = flattenText(titleInfo['book-title']) || fallbackTitle;

  const authorNode = ensureArray(titleInfo.author)[0] as Record<string, unknown> | undefined;
  const authorParts = authorNode
    ? [
        flattenText(authorNode['first-name']),
        flattenText(authorNode['middle-name']),
        flattenText(authorNode['last-name']),
        flattenText(authorNode.nickname),
      ].filter(Boolean)
    : [];
  const author = authorParts.join(' ') || '佚名';
  const description = flattenText(titleInfo.annotation) || undefined;

  // Cover image extraction from <binary id="...">
  let coverImageUri: string | undefined;
  const coverHref =
    (titleInfo?.coverpage?.image as Record<string, unknown> | undefined)?.['@_href'] ?? '';
  const coverId = String(coverHref).replace(/^#/, '');
  const binaries = ensureArray(fb.binary) as Record<string, unknown>[];
  const matchedBinary = coverId
    ? binaries.find((b) => b['@_id'] === coverId)
    : binaries.find((b) => String(b['@_content-type'] ?? '').startsWith('image/'));
  if (matchedBinary && typeof matchedBinary['#text'] === 'string') {
    const mime = String(matchedBinary['@_content-type'] ?? 'image/jpeg');
    const b64 = matchedBinary['#text'].replace(/\s+/g, '');
    if (b64) coverImageUri = `data:${mime};base64,${b64}`;
  }

  const bodies = ensureArray(fb.body) as Record<string, unknown>[];
  const mainBody = bodies[0] ?? {};
  const rawChapters: { title: string; blocks: ContentBlock[] }[] = [];

  const topSections = ensureArray(mainBody.section) as Record<string, unknown>[];
  topSections.forEach((sec, idx) => {
    parseSectionBlocks(sec, rawChapters, `第 ${idx + 1} 章`);
  });

  if (rawChapters.length === 0) {
    const fallbackText = flattenText(mainBody);
    rawChapters.push({
      title,
      blocks: [{ type: 'paragraph', text: fallbackText || '（该 FB2 文件未解析到正文内容）' }],
    });
  }

  const chapters: Chapter[] = rawChapters.map((c, idx) => {
    const plainText = c.blocks
      .map((b) => (b.type === 'divider' || b.type === 'image' ? '' : b.text))
      .filter(Boolean)
      .join('\n');
    return {
      id: `fb2-ch-${idx}`,
      index: idx,
      title: c.title,
      blocks: c.blocks,
      plainText,
      wordCount: countReadableWords(plainText),
    };
  });

  const totalWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    title,
    author,
    description,
    coverImageUri,
    chapters,
    totalWords,
  };
}
