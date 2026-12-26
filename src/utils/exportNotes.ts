import { Platform, Share } from 'react-native';
import { Annotation, AppLanguage, Book } from '../types/book';

export function formatAnnotationsAsMarkdown(
  book: Book,
  annotations: Annotation[],
  language: AppLanguage = 'zh'
): string {
  const isEn = language === 'en';
  const lines: string[] = [
    `# ${book.title}`,
    isEn ? `> Author: ${book.author}` : `> 作者：${book.author}`,
    isEn
      ? `> Exported ${annotations.length} highlights & notes via InkFlow Reader`
      : `> 由 墨韵阅读 (InkFlow Reader) 导出，共 ${annotations.length} 条划线与笔记`,
    '',
  ];

  const sorted = [...annotations].sort(
    (a, b) => a.chapterIndex - b.chapterIndex || a.blockIndex - b.blockIndex
  );

  let lastChapter = '';
  for (const ann of sorted) {
    if (ann.chapterTitle !== lastChapter) {
      lines.push(`## ${ann.chapterTitle}`, '');
      lastChapter = ann.chapterTitle;
    }
    lines.push(`> ${ann.quote}`);
    if (ann.note.trim()) {
      lines.push('', isEn ? `**Note:** ${ann.note.trim()}` : `**批注：** ${ann.note.trim()}`);
    }
    lines.push('', '---', '');
  }

  return lines.join('\n').trim();
}

export async function shareBookAnnotations(
  book: Book,
  annotations: Annotation[],
  language: AppLanguage = 'zh'
): Promise<boolean> {
  if (annotations.length === 0) return false;
  const markdown = formatAnnotationsAsMarkdown(book, annotations, language);

  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(markdown);
      return true;
    } catch {
      return false;
    }
  }

  try {
    await Share.share({
      title: book.title,
      message: markdown,
    });
    return true;
  } catch {
    return false;
  }
}

export async function shareSingleQuote(
  book: Book,
  chapterTitle: string,
  quote: string,
  note?: string
): Promise<boolean> {
  const parts = [`「${quote}」`, `——《${book.title}》· ${book.author}（${chapterTitle}）`];
  if (note?.trim()) {
    parts.push(`\n批注：${note.trim()}`);
  }
  const message = parts.join('\n');

  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(message);
      return true;
    } catch {
      return false;
    }
  }

  try {
    await Share.share({ message });
    return true;
  } catch {
    return false;
  }
}
