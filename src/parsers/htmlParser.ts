import { Chapter, ContentBlock } from '../types/book';
import { countReadableWords } from './encoding';
import { ParsedBookResult } from './txtParser';

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&mdash;/gi, '—')
    .replace(/&ndash;/gi, '–')
    .replace(/&hellip;/gi, '…')
    .replace(/&#(\d+);/g, (_, num) => {
      const cp = parseInt(num, 10);
      return Number.isNaN(cp) ? '' : String.fromCodePoint(cp);
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isNaN(cp) ? '' : String.fromCodePoint(cp);
    });
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ''))
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function finalizeChapter(index: number, title: string, blocks: ContentBlock[]): Chapter {
  const plainText = blocks
    .map((b) => (b.type === 'divider' || b.type === 'image' ? '' : b.text))
    .filter(Boolean)
    .join('\n');
  return {
    id: `html-ch-${index}`,
    index,
    title,
    blocks,
    plainText,
    wordCount: countReadableWords(plainText),
  };
}

export function parseHtmlBook(rawHtml: string, fileName: string): ParsedBookResult {
  const fallbackTitle = fileName.replace(/\.[^/.]+$/, '').trim() || '网页文档';
  const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (titleMatch ? stripTags(titleMatch[1]) : '') || fallbackTitle;

  const authorMeta =
    rawHtml.match(/<meta[^>]+name=["']author["'][^>]+content=["']([^"']+)["']/i) ||
    rawHtml.match(/<meta[^>]+content=["']([^"']+)["'][^>]+name=["']author["']/i);
  const author = authorMeta?.[1]?.trim() || 'HTML 文档';

  const bodyMatch = rawHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const body = (bodyMatch ? bodyMatch[1] : rawHtml)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, '');

  const rawChapters: { title: string; blocks: ContentBlock[] }[] = [];
  let currentTitle = title;
  let currentBlocks: ContentBlock[] = [];

  const pushChapter = () => {
    if (currentBlocks.length > 0) {
      rawChapters.push({ title: currentTitle, blocks: currentBlocks });
      currentBlocks = [];
    }
  };

  const blockRegex = /<(h[1-6]|p|blockquote|li|pre|div)[^>]*>([\s\S]*?)<\/\1>|<hr\s*\/?>/gi;
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(body)) !== null) {
    if (!match[1]) {
      currentBlocks.push({ type: 'divider' });
      continue;
    }

    const tag = match[1].toLowerCase();
    const inner = match[2] ?? '';

    if (tag === 'div' && /<(h[1-6]|p|blockquote|li|pre|div)\b/i.test(inner)) {
      continue;
    }

    if (tag === 'pre') {
      const code = decodeHtmlEntities(inner.replace(/<[^>]+>/g, '')).trim();
      if (code) currentBlocks.push({ type: 'code', text: code });
      continue;
    }

    const text = stripTags(inner);
    if (!text) continue;

    if (tag === 'h1' || tag === 'h2') {
      const level = tag === 'h1' ? 1 : 2;
      if (currentBlocks.length > 0) {
        pushChapter();
      }
      currentTitle = text;
      currentBlocks.push({ type: 'heading', level, text });
    } else if (tag.startsWith('h')) {
      currentBlocks.push({ type: 'heading', level: 3, text });
    } else if (tag === 'blockquote') {
      currentBlocks.push({ type: 'quote', text });
    } else if (tag === 'li') {
      currentBlocks.push({ type: 'list_item', text });
    } else {
      currentBlocks.push({ type: 'paragraph', text });
    }
  }

  pushChapter();

  if (rawChapters.length === 0) {
    const fallback = stripTags(body);
    const paras = fallback
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);
    rawChapters.push({
      title,
      blocks:
        paras.length > 0
          ? paras.map((text): ContentBlock => ({ type: 'paragraph', text }))
          : [{ type: 'paragraph', text: '（该 HTML 文档暂无正文内容）' }],
    });
  }

  const chapters = rawChapters.map((c, idx) => finalizeChapter(idx, c.title, c.blocks));
  const totalWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    title,
    author,
    chapters,
    totalWords,
  };
}
