import { Chapter, ContentBlock } from '../types/book';
import { countReadableWords } from './encoding';

export interface ParsedBookResult {
  title: string;
  author: string;
  description?: string;
  coverImageUri?: string;
  chapters: Chapter[];
  totalWords: number;
}

const CHAPTER_HEADING_PATTERNS: RegExp[] = [
  /^\s*第[零〇一二三四五六七八九十百千万两\d]+[章节回卷集部篇](?:[\s:：、.\-—·]+.*)?$/,
  /^\s*(?:序章|序言|楔子|引子|前言|自序|后记|尾声|终章|番外|附录)(?:[\s:：、.\-—·]+.*)?$/,
  /^\s*(?:Chapter|CHAPTER|Part|PART)\s+(?:\d+|[IVXLCDM]+)(?:[\s:.\-—]+.*)?$/,
  /^\s*(?:Prologue|Epilogue|Introduction|Preface)(?:[\s:.\-—]+.*)?$/i,
  /^\s*[【\[]第?[零〇一二三四五六七八九十百千万\d]+[章节回]?[】\]].*$/,
];

const MAX_FALLBACK_CHAPTER_CHARS = 3600;

function isChapterHeading(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 64) return false;
  return CHAPTER_HEADING_PATTERNS.some((pattern) => pattern.test(trimmed));
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^/.]+$/, '').trim() || '未命名图书';
}

function detectAuthorFromHeader(lines: string[]): string {
  const sample = lines.slice(0, 15);
  for (const line of sample) {
    const m = line.trim().match(/^(?:作者|著|Author)\s*[:：]\s*(.+)$/i);
    if (m && m[1].trim().length > 0 && m[1].trim().length <= 40) {
      return m[1].trim();
    }
  }
  return '佚名';
}

function buildChapter(index: number, title: string, paragraphs: string[]): Chapter {
  const blocks: ContentBlock[] = [
    { type: 'heading', level: 2, text: title },
    ...paragraphs
      .map((p) => p.trim())
      .filter(Boolean)
      .map((text): ContentBlock => ({ type: 'paragraph', text })),
  ];
  const plainText = [title, ...paragraphs].join('\n');
  return {
    id: `ch-${index}`,
    index,
    title,
    blocks,
    plainText,
    wordCount: countReadableWords(plainText),
  };
}

function splitLongTextIntoSections(title: string, paragraphs: string[]): Chapter[] {
  if (paragraphs.length === 0) {
    return [buildChapter(0, title, ['（该文件暂无正文内容）'])];
  }

  const chapters: Chapter[] = [];
  let bucket: string[] = [];
  let charCount = 0;

  for (const p of paragraphs) {
    if (charCount + p.length > MAX_FALLBACK_CHAPTER_CHARS && bucket.length > 0) {
      chapters.push(buildChapter(chapters.length, `第 ${chapters.length + 1} 节`, bucket));
      bucket = [];
      charCount = 0;
    }
    bucket.push(p);
    charCount += p.length;
  }

  if (bucket.length > 0) {
    const sectionTitle = chapters.length === 0 ? '正文' : `第 ${chapters.length + 1} 节`;
    chapters.push(buildChapter(chapters.length, sectionTitle, bucket));
  }

  return chapters;
}

export function parseTxtBook(rawText: string, fileName: string): ParsedBookResult {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');
  const title = stripExtension(fileName);
  const author = detectAuthorFromHeader(lines);

  const rawChapters: { title: string; paragraphs: string[] }[] = [];
  let currentTitle = '引子';
  let currentParagraphs: string[] = [];
  let foundAnyHeading = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    if (!foundAnyHeading && /^(?:作者|著|书名|Author|Title)\s*[:：]/i.test(trimmed)) {
      continue;
    }

    if (isChapterHeading(trimmed)) {
      if (currentParagraphs.length > 0) {
        rawChapters.push({ title: currentTitle, paragraphs: currentParagraphs });
      }
      currentTitle = trimmed;
      currentParagraphs = [];
      foundAnyHeading = true;
    } else {
      currentParagraphs.push(trimmed);
    }
  }

  if (currentParagraphs.length > 0 || (foundAnyHeading && rawChapters.length === 0)) {
    rawChapters.push({ title: currentTitle, paragraphs: currentParagraphs });
  }

  let chapters: Chapter[];
  if (foundAnyHeading && rawChapters.length > 0) {
    chapters = rawChapters.map((c, idx) => buildChapter(idx, c.title, c.paragraphs));
  } else {
    const allParagraphs = lines.map((l) => l.trim()).filter(Boolean);
    chapters = splitLongTextIntoSections(title, allParagraphs);
  }

  const totalWords = chapters.reduce((acc, ch) => acc + ch.wordCount, 0);
  return {
    title,
    author,
    chapters,
    totalWords,
  };
}
