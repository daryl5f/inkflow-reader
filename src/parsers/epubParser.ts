import JSZip from 'jszip';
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

function resolveRelativePath(baseDir: string, href: string): string {
  const cleanHref = decodeURIComponent(href.split('#')[0]);
  if (!baseDir) return cleanHref.replace(/^\/+/, '');
  const parts = [...baseDir.split('/').filter(Boolean), ...cleanHref.split('/').filter(Boolean)];
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      resolved.pop();
    } else {
      resolved.push(part);
    }
  }
  return resolved.join('/');
}

function getDirName(filePath: string): string {
  const idx = filePath.lastIndexOf('/');
  return idx >= 0 ? filePath.slice(0, idx) : '';
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(parseInt(num, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));
}

function stripHtmlTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ''))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTextValue(node: unknown): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node).trim();
  if (Array.isArray(node)) {
    return node.map(extractTextValue).filter(Boolean).join(' / ');
  }
  if (node && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (typeof obj['#text'] === 'string' || typeof obj['#text'] === 'number') {
      return String(obj['#text']).trim();
    }
  }
  return '';
}

function htmlToBlocks(xhtml: string): { headingTitle?: string; blocks: ContentBlock[] } {
  const bodyMatch = xhtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const body = (bodyMatch ? bodyMatch[1] : xhtml)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');

  const blocks: ContentBlock[] = [];
  let headingTitle: string | undefined;

  const blockRegex = /<(h[1-6]|p|blockquote|li|pre|div)[^>]*>([\s\S]*?)<\/\1>|<hr\s*\/?>/gi;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(body)) !== null) {
    if (!match[1]) {
      blocks.push({ type: 'divider' });
      continue;
    }

    const tag = match[1].toLowerCase();
    const inner = match[2] ?? '';

    // Skip wrapper <div> elements that contain nested block elements to avoid duplication
    if (tag === 'div' && /<(h[1-6]|p|blockquote|li|pre|div)\b/i.test(inner)) {
      continue;
    }

    if (tag === 'pre') {
      const codeText = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).trim();
      if (codeText) {
        blocks.push({ type: 'code', text: codeText });
      }
      continue;
    }

    const text = stripHtmlTags(inner);
    if (!text) continue;

    if (tag.startsWith('h')) {
      const num = Math.min(3, Math.max(1, parseInt(tag[1], 10) || 2)) as 1 | 2 | 3;
      if (!headingTitle) headingTitle = text;
      blocks.push({ type: 'heading', level: num, text });
    } else if (tag === 'blockquote') {
      blocks.push({ type: 'quote', text });
    } else if (tag === 'li') {
      blocks.push({ type: 'list_item', text });
    } else {
      blocks.push({ type: 'paragraph', text });
    }
  }

  if (blocks.length === 0) {
    const fallback = stripHtmlTags(body);
    if (fallback) {
      blocks.push({ type: 'paragraph', text: fallback });
    }
  }

  return { headingTitle, blocks };
}

function collectNcxTitles(navPoints: unknown, baseDir: string, map: Map<string, string>) {
  for (const point of ensureArray(navPoints)) {
    if (!point || typeof point !== 'object') continue;
    const p = point as Record<string, unknown>;
    const label = extractTextValue((p.navLabel as Record<string, unknown> | undefined)?.text);
    const src = (p.content as Record<string, unknown> | undefined)?.['@_src'];
    if (label && typeof src === 'string') {
      const resolved = resolveRelativePath(baseDir, src);
      if (!map.has(resolved)) map.set(resolved, label);
    }
    if (p.navPoint) {
      collectNcxTitles(p.navPoint, baseDir, map);
    }
  }
}

function collectNavHtmlTitles(navHtml: string, baseDir: string, map: Map<string, string>) {
  const linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(navHtml)) !== null) {
    const href = match[1];
    const label = stripHtmlTags(match[2]);
    if (href && label) {
      const resolved = resolveRelativePath(baseDir, href);
      if (!map.has(resolved)) map.set(resolved, label);
    }
  }
}

export async function parseEpubBook(bytes: Uint8Array, fileName: string): Promise<ParsedBookResult> {
  const zip = await JSZip.loadAsync(bytes);

  const containerEntry = zip.file('META-INF/container.xml');
  if (!containerEntry) {
    throw new Error('无效的 EPUB 文件：缺少 META-INF/container.xml');
  }

  const containerXml = await containerEntry.async('text');
  const containerObj = xmlParser.parse(containerXml);
  const rootfiles = ensureArray(containerObj?.container?.rootfiles?.rootfile);
  const opfPath: string | undefined = rootfiles[0]?.['@_full-path'];
  if (!opfPath) {
    throw new Error('无效的 EPUB 文件：未找到 OPF 清单路径');
  }

  const opfEntry = zip.file(opfPath);
  if (!opfEntry) {
    throw new Error(`无效的 EPUB 文件：无法读取 ${opfPath}`);
  }

  const opfDir = getDirName(opfPath);
  const opfXml = await opfEntry.async('text');
  const opfObj = xmlParser.parse(opfXml);
  const pkg = opfObj?.package ?? {};
  const metadata = pkg.metadata ?? {};

  const fallbackTitle = fileName.replace(/\.[^/.]+$/, '').trim() || '未命名 EPUB';
  const title = extractTextValue(metadata.title) || fallbackTitle;
  const author = extractTextValue(metadata.creator) || '佚名';
  const description = extractTextValue(metadata.description) || undefined;

  const manifestItems = ensureArray(pkg.manifest?.item) as Record<string, string>[];
  const manifestById = new Map<string, { href: string; mediaType: string; properties: string }>();

  let coverId: string | undefined;
  for (const meta of ensureArray(metadata.meta) as Record<string, string>[]) {
    if (meta?.['@_name'] === 'cover' && meta?.['@_content']) {
      coverId = meta['@_content'];
    }
  }

  let coverHref: string | undefined;
  let coverMime: string | undefined;
  let ncxPath: string | undefined;
  let navPath: string | undefined;

  for (const item of manifestItems) {
    const id = item['@_id'];
    const href = item['@_href'];
    const mediaType = item['@_media-type'] ?? '';
    const properties = item['@_properties'] ?? '';
    if (!id || !href) continue;

    manifestById.set(id, { href, mediaType, properties });

    if (
      (coverId && id === coverId) ||
      properties.split(/\s+/).includes('cover-image') ||
      (id.toLowerCase().includes('cover') && mediaType.startsWith('image/'))
    ) {
      if (!coverHref) {
        coverHref = resolveRelativePath(opfDir, href);
        coverMime = mediaType || 'image/jpeg';
      }
    }

    if (mediaType === 'application/x-dtbncx+xml') {
      ncxPath = resolveRelativePath(opfDir, href);
    }
    if (properties.split(/\s+/).includes('nav')) {
      navPath = resolveRelativePath(opfDir, href);
    }
  }

  let coverImageUri: string | undefined;
  if (coverHref) {
    const coverEntry = zip.file(coverHref);
    if (coverEntry) {
      const coverBase64 = await coverEntry.async('base64');
      coverImageUri = `data:${coverMime};base64,${coverBase64}`;
    }
  }

  const tocTitleMap = new Map<string, string>();
  if (navPath) {
    const navEntry = zip.file(navPath);
    if (navEntry) {
      const navHtml = await navEntry.async('text');
      collectNavHtmlTitles(navHtml, getDirName(navPath), tocTitleMap);
    }
  }
  if (ncxPath) {
    const ncxEntry = zip.file(ncxPath);
    if (ncxEntry) {
      const ncxXml = await ncxEntry.async('text');
      const ncxObj = xmlParser.parse(ncxXml);
      collectNcxTitles(ncxObj?.ncx?.navMap?.navPoint, getDirName(ncxPath), tocTitleMap);
    }
  }

  const spineRefs = ensureArray(pkg.spine?.itemref) as Record<string, string>[];
  const chapters: Chapter[] = [];

  for (const ref of spineRefs) {
    const idref = ref['@_idref'];
    if (!idref) continue;
    const item = manifestById.get(idref);
    if (!item) continue;

    const fullPath = resolveRelativePath(opfDir, item.href);
    const fileEntry = zip.file(fullPath);
    if (!fileEntry) continue;

    const xhtml = await fileEntry.async('text');
    const { headingTitle, blocks } = htmlToBlocks(xhtml);
    if (blocks.length === 0) continue;

    const titleTagMatch = xhtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const titleFromTag = titleTagMatch ? stripHtmlTags(titleTagMatch[1]) : undefined;
    const chapterTitle =
      tocTitleMap.get(fullPath) ||
      headingTitle ||
      (titleFromTag && titleFromTag !== title ? titleFromTag : undefined) ||
      `第 ${chapters.length + 1} 章`;

    const plainText = blocks
      .map((b) => (b.type === 'divider' || b.type === 'image' ? '' : b.text))
      .filter(Boolean)
      .join('\n');

    chapters.push({
      id: `epub-ch-${chapters.length}`,
      index: chapters.length,
      title: chapterTitle,
      blocks,
      plainText,
      wordCount: countReadableWords(plainText),
    });
  }

  if (chapters.length === 0) {
    chapters.push({
      id: 'epub-ch-0',
      index: 0,
      title,
      blocks: [{ type: 'paragraph', text: '（该 EPUB 文件未解析到可读章节内容）' }],
      plainText: '（该 EPUB 文件未解析到可读章节内容）',
      wordCount: 0,
    });
  }

  const totalWords = chapters.reduce((acc, ch) => acc + ch.wordCount, 0);

  return {
    title,
    author,
    description,
    coverImageUri,
    chapters,
    totalWords,
  };
}
