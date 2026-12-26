import { Book, BookContent, BookFormat } from '../types/book';
import { pickCoverPalette } from '../constants/covers';
import { parseCbzBook } from './cbzParser';
import { parseDocxBook } from './docxParser';
import { decodeTextBytes } from './encoding';
import { parseEpubBook } from './epubParser';
import { parseFb2Book } from './fb2Parser';
import { parseHtmlBook } from './htmlParser';
import { parseMarkdownBook } from './markdownParser';
import { parseMobiBook } from './mobiParser';
import { parsePdfBook } from './pdfParser';
import { parseRtfBook } from './rtfParser';
import { parseTxtBook } from './txtParser';

export const SUPPORTED_EXTENSIONS_LABEL =
  'TXT / EPUB / PDF / MD / DOCX / MOBI / AZW / FB2 / HTML / RTF / CBZ';

export function detectBookFormat(fileName: string, mimeType?: string): BookFormat | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.epub') || mimeType === 'application/epub+zip') return 'epub';
  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') return 'pdf';
  if (
    lower.endsWith('.docx') ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx';
  }
  if (
    lower.endsWith('.mobi') ||
    lower.endsWith('.prc') ||
    lower.endsWith('.azw') ||
    mimeType === 'application/x-mobipocket-ebook'
  ) {
    return 'mobi';
  }
  if (lower.endsWith('.fb2') || mimeType === 'application/x-fictionbook+xml') return 'fb2';
  if (
    lower.endsWith('.html') ||
    lower.endsWith('.htm') ||
    lower.endsWith('.xhtml') ||
    mimeType === 'text/html' ||
    mimeType === 'application/xhtml+xml'
  ) {
    return 'html';
  }
  if (lower.endsWith('.rtf') || mimeType === 'application/rtf' || mimeType === 'text/rtf') {
    return 'rtf';
  }
  if (lower.endsWith('.cbz') || mimeType === 'application/vnd.comicbook+zip') return 'cbz';
  if (lower.endsWith('.md') || lower.endsWith('.markdown') || mimeType === 'text/markdown') {
    return 'md';
  }
  if (lower.endsWith('.txt') || lower.endsWith('.log') || mimeType === 'text/plain') return 'txt';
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
    throw new Error(`暂不支持该文件格式，目前支持：${SUPPORTED_EXTENSIONS_LABEL}`);
  }

  const now = Date.now();
  const bookId = `book-${now}-${Math.random().toString(36).slice(2, 8)}`;
  const palette = pickCoverPalette(input.fileName + bookId);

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

  let parsed;
  let detectedEncoding: string | undefined;

  if (format === 'epub') {
    parsed = await parseEpubBook(input.bytes, input.fileName);
  } else if (format === 'docx') {
    parsed = await parseDocxBook(input.bytes, input.fileName);
  } else if (format === 'cbz') {
    parsed = await parseCbzBook(input.bytes, input.fileName);
  } else if (format === 'mobi') {
    parsed = parseMobiBook(input.bytes, input.fileName);
  } else {
    const decoded = decodeTextBytes(input.bytes);
    detectedEncoding = decoded.encoding;
    if (format === 'md') {
      parsed = parseMarkdownBook(decoded.text, input.fileName);
    } else if (format === 'html') {
      parsed = parseHtmlBook(decoded.text, input.fileName);
    } else if (format === 'fb2') {
      parsed = parseFb2Book(decoded.text, input.fileName);
    } else if (format === 'rtf') {
      parsed = parseRtfBook(decoded.text, input.fileName);
    } else {
      parsed = parseTxtBook(decoded.text, input.fileName);
    }
  }

  const book: Book = {
    id: bookId,
    title: parsed.title,
    author: parsed.author,
    description: parsed.description,
    format,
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
    format,
    chapters: parsed.chapters,
  };

  return { book, content, detectedEncoding };
}
