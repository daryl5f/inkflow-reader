export type BookFormat =
  | 'txt'
  | 'epub'
  | 'pdf'
  | 'md'
  | 'docx'
  | 'mobi'
  | 'fb2'
  | 'html'
  | 'rtf'
  | 'cbz';

export type AppLanguage = 'zh' | 'en';
export type AppearanceMode = 'system' | 'light' | 'dark';
export type AccentColorId = 'blue' | 'amber' | 'forest' | 'indigo' | 'crimson';
export type MainTabId = 'bookshelf' | 'stats' | 'settings';
export type BookshelfSortBy = 'recent' | 'title' | 'progress' | 'added';

export interface AppPreferences {
  language: AppLanguage;
  appearance: AppearanceMode;
  accentColor: AccentColorId;
  dailyGoalMinutes: number;
}

export interface ReadingSession {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookFormat: BookFormat;
  coverColor: string;
  coverAccent: string;
  chapterTitle: string;
  durationSeconds: number;
  endedAt: number;
  dateKey: string;
}

export interface ReadingStats {
  dailySeconds: Record<string, number>;
  checkInDates: string[];
  sessions: ReadingSession[];
}

export interface TextRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
}

export type ContentBlock =
  | {
      type: 'heading';
      level: 1 | 2 | 3;
      text: string;
    }
  | {
      type: 'paragraph';
      text: string;
      runs?: TextRun[];
    }
  | {
      type: 'quote';
      text: string;
    }
  | {
      type: 'code';
      text: string;
      language?: string;
    }
  | {
      type: 'list_item';
      text: string;
      ordered?: boolean;
      index?: number;
    }
  | {
      type: 'image';
      uri: string;
      caption?: string;
    }
  | {
      type: 'divider';
    };

export interface Chapter {
  id: string;
  index: number;
  title: string;
  blocks: ContentBlock[];
  plainText: string;
  wordCount: number;
}

export interface PdfPageData {
  pageNumber: number;
  text: string;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  format: BookFormat;
  description?: string;
  coverColor: string;
  coverAccent: string;
  coverImageUri?: string;
  fileName: string;
  fileSize: number;
  addedAt: number;
  lastReadAt: number;
  totalChapters: number;
  totalWords: number;
  isSample?: boolean;
  isFavorite?: boolean;
  isFinished?: boolean;
}

export interface BookContent {
  bookId: string;
  format: BookFormat;
  chapters: Chapter[];
  pdfBase64?: string;
  pdfPages?: PdfPageData[];
}

export interface ReadingProgress {
  bookId: string;
  chapterIndex: number;
  pageIndex: number;
  scrollOffset: number;
  percent: number;
  updatedAt: number;
}

export interface Bookmark {
  id: string;
  bookId: string;
  chapterIndex: number;
  chapterTitle: string;
  pageIndex?: number;
  excerpt: string;
  createdAt: number;
}

export type HighlightColor = 'amber' | 'sage' | 'sky' | 'rose';

export interface Annotation {
  id: string;
  bookId: string;
  chapterIndex: number;
  chapterTitle: string;
  blockIndex: number;
  quote: string;
  note: string;
  color: HighlightColor;
  createdAt: number;
  updatedAt: number;
}

export type ReaderThemeId = 'paper' | 'sepia' | 'sage' | 'night' | 'oled';
export type FontFamilyId = 'system' | 'serif' | 'sans' | 'mono';
export type ReadingMode = 'scroll' | 'paged';
export type PageTurnStyle = 'slide' | 'instant' | 'scroll';
export type LayoutPresetId = 'compact' | 'book' | 'relaxed' | 'large' | 'custom';

export interface ReaderSettings {
  theme: ReaderThemeId;
  fontSize: number;
  lineHeight: number;
  paragraphSpacing: number;
  horizontalPadding: number;
  fontFamily: FontFamilyId;
  readingMode: ReadingMode;
  pageTurnStyle?: PageTurnStyle;
  layoutPreset?: LayoutPresetId;
  brightness: number; // 0.45..1.0 screen dimmer multiplier
  fontWeight: 'regular' | 'medium';
  firstLineIndent: boolean;
  textAlign: 'left' | 'justify';
  tapToTurnPage: boolean;
  ttsRate: number;
  ttsPitch: number;
  ttsAutoNextChapter: boolean;
}

export interface SearchResult {
  chapterIndex: number;
  chapterTitle: string;
  blockIndex: number;
  snippet: string;
  matchStart: number;
  matchLength: number;
}
