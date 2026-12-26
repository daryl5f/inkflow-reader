import { Chapter, ContentBlock, TextRun } from '../types/book';
import { countReadableWords } from './encoding';
import { ParsedBookResult } from './txtParser';

function parseInlineRuns(text: string): TextRun[] {
  const runs: TextRun[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[([^\]]+)\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      runs.push({ text: text.slice(lastIndex, match.index) });
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      runs.push({ text: token.slice(2, -2), bold: true });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      runs.push({ text: token.slice(1, -1), italic: true });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      runs.push({ text: token.slice(1, -1), code: true });
    } else if (match[2]) {
      runs.push({ text: match[2], bold: false });
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    runs.push({ text: text.slice(lastIndex) });
  }

  return runs.length > 0 ? runs : [{ text }];
}

function stripMarkdownSyntax(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}

function finalizeChapter(index: number, title: string, blocks: ContentBlock[]): Chapter {
  const plainParts = blocks.map((b) => {
    if (b.type === 'divider' || b.type === 'image') return '';
    return b.text;
  });
  const plainText = plainParts.filter(Boolean).join('\n');
  return {
    id: `md-ch-${index}`,
    index,
    title,
    blocks,
    plainText,
    wordCount: countReadableWords(plainText),
  };
}

export function parseMarkdownBook(rawText: string, fileName: string): ParsedBookResult {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  let bookTitle = fileName.replace(/\.[^/.]+$/, '').trim() || 'Markdown 文档';
  let author = 'Markdown 笔记';
  let foundBookTitle = false;

  const chapters: { title: string; blocks: ContentBlock[] }[] = [];
  let currentTitle = '概览';
  let currentBlocks: ContentBlock[] = [];

  let inCodeBlock = false;
  let codeLang = '';
  let codeLines: string[] = [];

  const pushChapterIfNonEmpty = () => {
    if (currentBlocks.length > 0) {
      chapters.push({ title: currentTitle, blocks: currentBlocks });
      currentBlocks = [];
    }
  };

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed.startsWith('```')) {
      if (!inCodeBlock) {
        inCodeBlock = true;
        codeLang = trimmed.slice(3).trim();
        codeLines = [];
      } else {
        inCodeBlock = false;
        currentBlocks.push({
          type: 'code',
          language: codeLang || undefined,
          text: codeLines.join('\n'),
        });
        codeLines = [];
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (!trimmed) continue;

    // Author metadata hint
    const authorMatch = trimmed.match(/^(?:作者|Author)\s*[:：]\s*(.+)$/i);
    if (authorMatch && chapters.length === 0 && currentBlocks.length < 3) {
      author = authorMatch[1].trim();
    }

    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      currentBlocks.push({ type: 'divider' });
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      const headingText = stripMarkdownSyntax(headingMatch[2].trim());

      if (level === 1 && !foundBookTitle) {
        bookTitle = headingText;
        foundBookTitle = true;
        currentTitle = headingText;
        currentBlocks.push({ type: 'heading', level: 1, text: headingText });
        continue;
      }

      if (level <= 2) {
        pushChapterIfNonEmpty();
        currentTitle = headingText;
        currentBlocks.push({ type: 'heading', level, text: headingText });
      } else {
        currentBlocks.push({ type: 'heading', level: 3, text: headingText });
      }
      continue;
    }

    if (trimmed.startsWith('>')) {
      const quoteText = stripMarkdownSyntax(trimmed.replace(/^>\s?/, ''));
      currentBlocks.push({ type: 'quote', text: quoteText });
      continue;
    }

    const ulMatch = trimmed.match(/^[-*+]\s+(.+)$/);
    if (ulMatch) {
      currentBlocks.push({
        type: 'list_item',
        ordered: false,
        text: stripMarkdownSyntax(ulMatch[1]),
      });
      continue;
    }

    const olMatch = trimmed.match(/^(\d+)[.)]\s+(.+)$/);
    if (olMatch) {
      currentBlocks.push({
        type: 'list_item',
        ordered: true,
        index: parseInt(olMatch[1], 10),
        text: stripMarkdownSyntax(olMatch[2]),
      });
      continue;
    }

    const runs = parseInlineRuns(trimmed);
    currentBlocks.push({
      type: 'paragraph',
      text: stripMarkdownSyntax(trimmed),
      runs,
    });
  }

  if (inCodeBlock && codeLines.length > 0) {
    currentBlocks.push({
      type: 'code',
      language: codeLang || undefined,
      text: codeLines.join('\n'),
    });
  }

  pushChapterIfNonEmpty();

  const finalChapters =
    chapters.length > 0
      ? chapters.map((ch, idx) => finalizeChapter(idx, ch.title, ch.blocks))
      : [finalizeChapter(0, bookTitle, [{ type: 'paragraph', text: '（该 Markdown 文件暂无内容）' }])];

  const totalWords = finalChapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    title: bookTitle,
    author,
    chapters: finalChapters,
    totalWords,
  };
}
