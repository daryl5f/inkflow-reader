import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  APP_CHROME_THEMES,
  DEFAULT_READER_SETTINGS,
  READER_THEMES,
} from './src/constants/themes';
import { BookshelfScreen } from './src/screens/BookshelfScreen';
import { ReaderScreen } from './src/screens/ReaderScreen';
import { pickAndImportBook } from './src/services/fileImporter';
import {
  deleteBookFromStorage,
  initializeLibrary,
  loadBookContent,
  saveAnnotations,
  saveBookmarks,
  saveImportedBook,
  saveReaderSettings,
  saveReadingProgress,
  updateBookLastRead,
} from './src/storage/bookStorage';
import {
  Annotation,
  Book,
  BookContent,
  Bookmark,
  HighlightColor,
  ReaderSettings,
  ReadingProgress,
} from './src/types/book';

export default function App() {
  const colorScheme = useColorScheme();
  const chrome = colorScheme === 'dark' ? APP_CHROME_THEMES.dark : APP_CHROME_THEMES.light;

  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [books, setBooks] = useState<Book[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, ReadingProgress>>({});
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_READER_SETTINGS);

  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [activeContent, setActiveContent] = useState<BookContent | null>(null);

  useEffect(() => {
    let mounted = true;
    initializeLibrary()
      .then((snapshot) => {
        if (!mounted) return;
        setBooks(snapshot.books);
        setProgressMap(snapshot.progressMap);
        setBookmarks(snapshot.bookmarks);
        setAnnotations(snapshot.annotations);
        setSettings(snapshot.settings);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleOpenBook = useCallback(async (book: Book) => {
    const content = await loadBookContent(book.id);
    if (!content) {
      Alert.alert('无法打开图书', '未找到该图书的本地正文缓存，请尝试重新导入。');
      return;
    }
    const now = Date.now();
    setActiveBook({ ...book, lastReadAt: now });
    setActiveContent(content);
    const updatedBooks = await updateBookLastRead(book.id, now);
    setBooks(updatedBooks);
  }, []);

  const handleImportBook = useCallback(async () => {
    setImporting(true);
    try {
      const result = await pickAndImportBook();
      if (result.canceled || !result.book || !result.content) return;

      const updatedBooks = await saveImportedBook(result.book, result.content);
      setBooks(updatedBooks);

      const encHint = result.detectedEncoding ? ` · ${result.detectedEncoding.toUpperCase()}` : '';
      setStatusMessage(
        `已导入《${result.book.title}》（${result.book.format.toUpperCase()}${encHint} · 共 ${result.book.totalChapters} 章节）`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '导入失败，请确认文件格式有效。';
      if (Platform.OS === 'web') {
        setStatusMessage(msg);
      } else {
        Alert.alert('导入失败', msg);
      }
    } finally {
      setImporting(false);
    }
  }, []);

  const handleDeleteBook = useCallback(async (bookId: string) => {
    await deleteBookFromStorage(bookId);
    setBooks((prev) => prev.filter((b) => b.id !== bookId));
    setBookmarks((prev) => prev.filter((bm) => bm.bookId !== bookId));
    setAnnotations((prev) => prev.filter((a) => a.bookId !== bookId));
    setProgressMap((prev) => {
      const next = { ...prev };
      delete next[bookId];
      return next;
    });
    setStatusMessage('已从书架移除该图书');
  }, []);

  const handleUpdateProgress = useCallback((progress: ReadingProgress) => {
    setProgressMap((prev) => {
      const existing = prev[progress.bookId];
      if (
        existing &&
        existing.chapterIndex === progress.chapterIndex &&
        existing.pageIndex === progress.pageIndex &&
        existing.percent === progress.percent
      ) {
        return prev;
      }
      const next = { ...prev, [progress.bookId]: progress };
      saveReadingProgress(next);
      return next;
    });
  }, []);

  const handleToggleBookmark = useCallback(
    (chapterIndex: number, chapterTitle: string, excerpt: string) => {
      if (!activeBook) return;
      setBookmarks((prev) => {
        const existing = prev.find(
          (bm) => bm.bookId === activeBook.id && bm.chapterIndex === chapterIndex
        );
        const next = existing
          ? prev.filter((bm) => bm.id !== existing.id)
          : [
              {
                id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                bookId: activeBook.id,
                chapterIndex,
                chapterTitle,
                excerpt,
                createdAt: Date.now(),
              },
              ...prev,
            ];
        saveBookmarks(next);
        return next;
      });
    },
    [activeBook]
  );

  const handleDeleteBookmark = useCallback((bookmarkId: string) => {
    setBookmarks((prev) => {
      const next = prev.filter((bm) => bm.id !== bookmarkId);
      saveBookmarks(next);
      return next;
    });
  }, []);

  const handleSaveAnnotation = useCallback(
    (payload: {
      existingId?: string;
      chapterIndex: number;
      chapterTitle: string;
      blockIndex: number;
      quote: string;
      note: string;
      color: HighlightColor;
    }) => {
      if (!activeBook) return;
      const now = Date.now();
      setAnnotations((prev) => {
        const next = payload.existingId
          ? prev.map((a) =>
              a.id === payload.existingId
                ? { ...a, color: payload.color, note: payload.note, updatedAt: now }
                : a
            )
          : [
              {
                id: `ann-${now}-${Math.random().toString(36).slice(2, 6)}`,
                bookId: activeBook.id,
                chapterIndex: payload.chapterIndex,
                chapterTitle: payload.chapterTitle,
                blockIndex: payload.blockIndex,
                quote: payload.quote,
                note: payload.note,
                color: payload.color,
                createdAt: now,
                updatedAt: now,
              },
              ...prev,
            ];
        saveAnnotations(next);
        return next;
      });
    },
    [activeBook]
  );

  const handleDeleteAnnotation = useCallback((annotationId: string) => {
    setAnnotations((prev) => {
      const next = prev.filter((a) => a.id !== annotationId);
      saveAnnotations(next);
      return next;
    });
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveReaderSettings(next);
      return next;
    });
  }, []);

  const isReaderActive = Boolean(activeBook && activeContent);
  const statusBarStyle = isReaderActive
    ? READER_THEMES[settings.theme].isDark
      ? 'light'
      : 'dark'
    : chrome.isDark
    ? 'light'
    : 'dark';

  if (loading) {
    return (
      <SafeAreaProvider>
        <View style={[styles.loader, { backgroundColor: chrome.groupedBg }]}>
          <ActivityIndicator size="large" color={chrome.accentFill} />
          <Text style={[styles.loaderText, { color: chrome.secondaryLabel }]}>正在加载书架…</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={statusBarStyle} />
      {activeBook && activeContent ? (
        <ReaderScreen
          book={activeBook}
          content={activeContent}
          initialProgress={progressMap[activeBook.id]}
          bookmarks={bookmarks}
          annotations={annotations}
          settings={settings}
          onBack={() => {
            setActiveBook(null);
            setActiveContent(null);
          }}
          onUpdateProgress={handleUpdateProgress}
          onToggleBookmark={handleToggleBookmark}
          onDeleteBookmark={handleDeleteBookmark}
          onSaveAnnotation={handleSaveAnnotation}
          onDeleteAnnotation={handleDeleteAnnotation}
          onUpdateSettings={handleUpdateSettings}
        />
      ) : (
        <BookshelfScreen
          books={books}
          progressMap={progressMap}
          bookmarks={bookmarks}
          annotations={annotations}
          importing={importing}
          statusMessage={statusMessage}
          onDismissStatus={() => setStatusMessage(null)}
          onImportBook={handleImportBook}
          onOpenBook={handleOpenBook}
          onDeleteBook={handleDeleteBook}
        />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loaderText: {
    fontSize: 15,
    fontWeight: '500',
  },
});
