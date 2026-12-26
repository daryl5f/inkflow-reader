import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_READER_SETTINGS } from '../constants/themes';
import { buildSampleSeedData } from '../data/sampleBooks';
import {
  Annotation,
  Book,
  BookContent,
  Bookmark,
  ReaderSettings,
  ReadingProgress,
} from '../types/book';

const KEYS = {
  INITIALIZED: '@inkflow/initialized_v1',
  BOOKS: '@inkflow/books_v1',
  PROGRESS: '@inkflow/progress_v1',
  BOOKMARKS: '@inkflow/bookmarks_v1',
  ANNOTATIONS: '@inkflow/annotations_v1',
  SETTINGS: '@inkflow/settings_v1',
  CONTENT_PREFIX: '@inkflow/content_v1/',
};

export interface LibrarySnapshot {
  books: Book[];
  progressMap: Record<string, ReadingProgress>;
  bookmarks: Bookmark[];
  annotations: Annotation[];
  settings: ReaderSettings;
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

  const [books, progressMap, bookmarks, annotations, savedSettings] = await Promise.all([
    readJson<Book[]>(KEYS.BOOKS, []),
    readJson<Record<string, ReadingProgress>>(KEYS.PROGRESS, {}),
    readJson<Bookmark[]>(KEYS.BOOKMARKS, []),
    readJson<Annotation[]>(KEYS.ANNOTATIONS, []),
    readJson<Partial<ReaderSettings>>(KEYS.SETTINGS, {}),
  ]);

  return {
    books,
    progressMap,
    bookmarks,
    annotations,
    settings: { ...DEFAULT_READER_SETTINGS, ...savedSettings },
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
