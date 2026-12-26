import { Book, BookContent, BookFormat } from '../types/book';
import { pickCoverPalette } from '../constants/covers';
import { decodeTextBytes } from './encoding';
import { parseEpubBook } from './epubParser';
import { parseMarkdownBook } from './markdownParser';
import { parsePdfBook } from './pdfParser';
import { parseTxtBook } from './txtParser';

export function detectBookFormat(fileName: string, mimeType?: string): BookFormat | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.epub') || mimeType === 'application/epub+zip') return 'epub';
  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') return 'pdf';
  if (lower.endsWith('.md') || lower.endsWith('.markdown') || mimeType === 'text/markdown') {
    return 'md';
  }
  if (lower.endsWith('.txt') || mimeType === 'text/plain') return 'txt';
  return null;
}

export interface ParseBookFileInput {
  fileName: string;
  mimeType?: string;
  bytes: Uint8Array;
  fileSize?: number;
}

export async function parseBookFile(
  input: ParseBookFileInput
): Promise<{ book: Book; content: BookContent; detectedEncoding?: string }> {
  const format = detectBookFormat(input.fileName, input.mimeType);
  if (!format) {
    throw new Error('暂不支持该文件格式，请选择 TXT、EPUB、PDF 或 Markdown (.md) 文件。');
  }

  const now = Date.now();
  const bookId = `book-${now}-${Math.random().toString(36).slice(2, 8)}`;
  const palette = pickCoverPalette(input.fileName + bookId);

  if (format === 'epub') {
    const parsed = await parseEpubBook(input.bytes, input.fileName);
    const book: Book = {
      id: bookId,
      title: parsed.title,
      author: parsed.author,
      description: parsed.description,
      format: 'epub',
      coverColor: palette.bg,
      coverAccent: palette.accent,
      coverImageUri: parsed.coverImageUri,
      fileName: input.fileName,
      fileSize: input.fileSize ?? input.bytes.length,
      addedAt: now,
      lastReadAt: now,
      totalChapters: parsed.chapters.length,
      totalWords: parsed.totalWords,
    };
    const content: BookContent = {
      bookId,
      format: 'epub',
      chapters: parsed.chapters,
    };
    return { book, content };
  }

  if (format === 'pdf') {
    const parsed = parsePdfBook(input.bytes, input.fileName);
    const book: Book = {
      id: bookId,
      title: parsed.title,
      author: parsed.author,
      format: 'pdf',
      coverColor: palette.bg,
      coverAccent: palette.accent,
      fileName: input.fileName,
      fileSize: input.fileSize ?? input.bytes.length,
      addedAt: now,
      lastReadAt: now,
      totalChapters: parsed.chapters.length,
      totalWords: parsed.totalWords,
    };
    const content: BookContent = {
      bookId,
      format: 'pdf',
      chapters: parsed.chapters,
      pdfBase64: parsed.pdfBase64,
      pdfPages: parsed.pdfPages,
    };
    return { book, content };
  }

  const { text, encoding } = decodeTextBytes(input.bytes);
  const parsed =
    format === 'md'
      ? parseMarkdownBook(text, input.fileName)
      : parseTxtBook(text, input.fileName);

  const book: Book = {
    id: bookId,
    title: parsed.title,
    author: parsed.author,
    format,
    coverColor: palette.bg,
    coverAccent: palette.accent,
    fileName: input.fileName,
    fileSize: input.fileSize ?? input.bytes.length,
    addedAt: now,
    lastReadAt: now,
    totalChapters: parsed.chapters.length,
    totalWords: parsed.totalWords,
  };
  const content: BookContent = {
    bookId,
    format,
    chapters: parsed.chapters,
  };

  return { book, content, detectedEncoding: encoding };
}
