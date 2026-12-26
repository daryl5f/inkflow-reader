import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_APP_PREFERENCES, DEFAULT_READER_SETTINGS } from '../constants/themes';
import { buildSampleSeedData } from '../data/sampleBooks';
import {
  Annotation,
  AppPreferences,
  Book,
  BookContent,
  Bookmark,
  ReaderSettings,
  ReadingProgress,
  ReadingStats,
} from '../types/book';
import { buildSampleReadingStats } from '../utils/stats';

const KEYS = {
  INITIALIZED: '@inkflow/initialized_v1',
  BOOKS: '@inkflow/books_v1',
  PROGRESS: '@inkflow/progress_v1',
  BOOKMARKS: '@inkflow/bookmarks_v1',
  ANNOTATIONS: '@inkflow/annotations_v1',
  SETTINGS: '@inkflow/settings_v1',
  PREFERENCES: '@inkflow/preferences_v1',
  STATS: '@inkflow/stats_v1',
  CONTENT_PREFIX: '@inkflow/content_v1/',
};

export interface LibrarySnapshot {
  books: Book[];
  progressMap: Record<string, ReadingProgress>;
  bookmarks: Bookmark[];
  annotations: Annotation[];
  settings: ReaderSettings;
  preferences: AppPreferences;
  stats: ReadingStats;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function initializeLibrary(): Promise<LibrarySnapshot> {
  const initialized = await AsyncStorage.getItem(KEYS.INITIALIZED);

  if (!initialized) {
    const seed = buildSampleSeedData();
    await writeJson(KEYS.BOOKS, seed.books);
    await writeJson(KEYS.BOOKMARKS, seed.bookmarks);
    await writeJson(KEYS.ANNOTATIONS, seed.annotations);
    await writeJson(KEYS.PROGRESS, {
      'sample-txt-1': {
        bookId: 'sample-txt-1',
        chapterIndex: 1,
        pageIndex: 0,
        scrollOffset: 0,
        percent: 32,
        updatedAt: Date.now() - 600_000,
      },
    });
    await writeJson(KEYS.SETTINGS, DEFAULT_READER_SETTINGS);

    for (const [bookId, content] of Object.entries(seed.contents)) {
      await writeJson(`${KEYS.CONTENT_PREFIX}${bookId}`, content);
    }

    await AsyncStorage.setItem(KEYS.INITIALIZED, 'true');
  }

  // Seed stats separately so existing v1 installs automatically get sample reading stats on first upgrade
  const existingStats = await AsyncStorage.getItem(KEYS.STATS);
  if (!existingStats) {
    await writeJson(KEYS.STATS, buildSampleReadingStats());
  }

  const [books, progressMap, bookmarks, annotations, savedSettings, savedPrefs, stats] =
    await Promise.all([
      readJson<Book[]>(KEYS.BOOKS, []),
      readJson<Record<string, ReadingProgress>>(KEYS.PROGRESS, {}),
      readJson<Bookmark[]>(KEYS.BOOKMARKS, []),
      readJson<Annotation[]>(KEYS.ANNOTATIONS, []),
      readJson<Partial<ReaderSettings>>(KEYS.SETTINGS, {}),
      readJson<Partial<AppPreferences>>(KEYS.PREFERENCES, {}),
      readJson<ReadingStats>(KEYS.STATS, buildSampleReadingStats()),
    ]);

  const mergedSettings: ReaderSettings = { ...DEFAULT_READER_SETTINGS, ...savedSettings };
  if (!savedSettings.layoutPreset) {
    mergedSettings.readingMode = 'paged';
    mergedSettings.pageTurnStyle = 'slide';
    mergedSettings.layoutPreset = 'book';
    mergedSettings.fontSize = DEFAULT_READER_SETTINGS.fontSize;
    mergedSettings.lineHeight = DEFAULT_READER_SETTINGS.lineHeight;
    mergedSettings.paragraphSpacing = DEFAULT_READER_SETTINGS.paragraphSpacing;
    mergedSettings.horizontalPadding = DEFAULT_READER_SETTINGS.horizontalPadding;
    mergedSettings.firstLineIndent = DEFAULT_READER_SETTINGS.firstLineIndent;
    mergedSettings.textAlign = DEFAULT_READER_SETTINGS.textAlign;
    await writeJson(KEYS.SETTINGS, mergedSettings);
  }

  // Seamless one-time sample book content enrichment for existing installs with short v1 seed
  let upgradedBooks = books;
  const oldSample = books.find((b) => b.id === 'sample-txt-1' && b.totalWords < 1000);
  if (oldSample) {
    const freshSeed = buildSampleSeedData();
    const freshBook = freshSeed.books.find((b) => b.id === 'sample-txt-1');
    const freshContent = freshSeed.contents['sample-txt-1'];
    if (freshBook && freshContent) {
      upgradedBooks = books.map((b) =>
        b.id === 'sample-txt-1'
          ? {
              ...b,
              totalWords: freshBook.totalWords,
              totalChapters: freshBook.totalChapters,
            }
          : b
      );
      await Promise.all([
        writeJson(KEYS.BOOKS, upgradedBooks),
        writeJson(`${KEYS.CONTENT_PREFIX}sample-txt-1`, freshContent),
      ]);
    }
  }

  return {
    books: upgradedBooks,
    progressMap,
    bookmarks,
    annotations,
    settings: mergedSettings,
    preferences: { ...DEFAULT_APP_PREFERENCES, ...savedPrefs },
    stats,
  };
}

export async function loadBookContent(bookId: string): Promise<BookContent | null> {
  return readJson<BookContent | null>(`${KEYS.CONTENT_PREFIX}${bookId}`, null);
}

export async function saveImportedBook(book: Book, content: BookContent): Promise<Book[]> {
  const existing = await readJson<Book[]>(KEYS.BOOKS, []);
  const next = [book, ...existing];
  await Promise.all([
    writeJson(KEYS.BOOKS, next),
    writeJson(`${KEYS.CONTENT_PREFIX}${book.id}`, content),
  ]);
  return next;
}

export async function deleteBookFromStorage(bookId: string): Promise<void> {
  const [books, progressMap, bookmarks, annotations] = await Promise.all([
    readJson<Book[]>(KEYS.BOOKS, []),
    readJson<Record<string, ReadingProgress>>(KEYS.PROGRESS, {}),
    readJson<Bookmark[]>(KEYS.BOOKMARKS, []),
    readJson<Annotation[]>(KEYS.ANNOTATIONS, []),
  ]);

  const nextBooks = books.filter((b) => b.id !== bookId);
  const nextProgress = { ...progressMap };
  delete nextProgress[bookId];
  const nextBookmarks = bookmarks.filter((bm) => bm.bookId !== bookId);
  const nextAnnotations = annotations.filter((a) => a.bookId !== bookId);

  await Promise.all([
    writeJson(KEYS.BOOKS, nextBooks),
    writeJson(KEYS.PROGRESS, nextProgress),
    writeJson(KEYS.BOOKMARKS, nextBookmarks),
    writeJson(KEYS.ANNOTATIONS, nextAnnotations),
    AsyncStorage.removeItem(`${KEYS.CONTENT_PREFIX}${bookId}`),
  ]);
}

export async function updateBookLastRead(bookId: string, timestamp: number): Promise<Book[]> {
  const books = await readJson<Book[]>(KEYS.BOOKS, []);
  const next = books.map((b) => (b.id === bookId ? { ...b, lastReadAt: timestamp } : b));
  await writeJson(KEYS.BOOKS, next);
  return next;
}

export async function updateBookMeta(
  bookId: string,
  patch: Partial<Pick<Book, 'isFavorite' | 'isFinished'>>
): Promise<Book[]> {
  const books = await readJson<Book[]>(KEYS.BOOKS, []);
  const next = books.map((b) => (b.id === bookId ? { ...b, ...patch } : b));
  await writeJson(KEYS.BOOKS, next);
  return next;
}

export async function saveReadingProgress(
  progressMap: Record<string, ReadingProgress>
): Promise<void> {
  await writeJson(KEYS.PROGRESS, progressMap);
}

export async function saveBookmarks(bookmarks: Bookmark[]): Promise<void> {
  await writeJson(KEYS.BOOKMARKS, bookmarks);
}

export async function saveAnnotations(annotations: Annotation[]): Promise<void> {
  await writeJson(KEYS.ANNOTATIONS, annotations);
}

export async function saveReaderSettings(settings: ReaderSettings): Promise<void> {
  await writeJson(KEYS.SETTINGS, settings);
}

export async function saveAppPreferences(preferences: AppPreferences): Promise<void> {
  await writeJson(KEYS.PREFERENCES, preferences);
}

export async function saveReadingStats(stats: ReadingStats): Promise<void> {
  await writeJson(KEYS.STATS, stats);
}
