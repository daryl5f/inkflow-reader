import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  StyleSheet,
  Text,
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomTabBar } from './src/components/BottomTabBar';
import {
  DEFAULT_APP_PREFERENCES,
  DEFAULT_READER_SETTINGS,
  getAppChrome,
  READER_THEMES,
} from './src/constants/themes';
import { TRANSLATIONS } from './src/i18n/translations';
import { BookshelfScreen } from './src/screens/BookshelfScreen';
import { ReaderScreen } from './src/screens/ReaderScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { StatsScreen } from './src/screens/StatsScreen';
import { pickAndImportBook } from './src/services/fileImporter';
import {
  deleteBookFromStorage,
  initializeLibrary,
  loadBookContent,
  saveAnnotations,
  saveAppPreferences,
  saveBookmarks,
  saveImportedBook,
  saveReaderSettings,
  saveReadingProgress,
  saveReadingStats,
  updateBookLastRead,
  updateBookMeta,
} from './src/storage/bookStorage';
import {
  Annotation,
  AppPreferences,
  Book,
  BookContent,
  Bookmark,
  HighlightColor,
  MainTabId,
  ReaderSettings,
  ReadingProgress,
  ReadingSession,
  ReadingStats,
} from './src/types/book';
import { buildSampleReadingStats, toDateKey } from './src/utils/stats';

export default function App() {
  const systemScheme = useColorScheme();
  const { width: winWidth } = useWindowDimensions();

  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<MainTabId>('bookshelf');
  const [shellWidth, setShellWidth] = useState(winWidth);
  const tabProgress = useRef(new Animated.Value(0)).current;
  const viewportWidth = shellWidth > 0 ? shellWidth : winWidth;

  const [books, setBooks] = useState<Book[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, ReadingProgress>>({});
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [settings, setSettings] = useState<ReaderSettings>(DEFAULT_READER_SETTINGS);
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_APP_PREFERENCES);
  const [stats, setStats] = useState<ReadingStats>(() => buildSampleReadingStats());

  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [activeContent, setActiveContent] = useState<BookContent | null>(null);

  const isDark =
    preferences.appearance === 'system'
      ? systemScheme === 'dark'
      : preferences.appearance === 'dark';

  const chrome = useMemo(
    () => getAppChrome(isDark, preferences.accentColor),
    [isDark, preferences.accentColor]
  );

  const t = TRANSLATIONS[preferences.language];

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
        setPreferences(snapshot.preferences);
        setStats(snapshot.stats);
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

  const handleOpenBookById = useCallback(
    (bookId: string) => {
      const target = books.find((b) => b.id === bookId);
      if (target) {
        handleOpenBook(target);
      }
    },
    [books, handleOpenBook]
  );

  const handleImportBook = useCallback(async () => {
    setImporting(true);
    try {
      const result = await pickAndImportBook();
      if (result.canceled || !result.book || !result.content) return;

      const updatedBooks = await saveImportedBook(result.book, result.content);
      setBooks(updatedBooks);

      const encHint = result.detectedEncoding ? ` · ${result.detectedEncoding.toUpperCase()}` : '';
      setStatusMessage(
        t.bookshelf.importedToast(
          result.book.title,
          `${result.book.format.toUpperCase()}${encHint}`,
          result.book.totalChapters
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : '导入失败，请确认文件格式有效。';
      if (Platform.OS === 'web') {
        setStatusMessage(msg);
      } else {
        Alert.alert('Import Error', msg);
      }
    } finally {
      setImporting(false);
    }
  }, [t]);

  const handleDeleteBook = useCallback(
    async (bookId: string) => {
      await deleteBookFromStorage(bookId);
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
      setBookmarks((prev) => prev.filter((bm) => bm.bookId !== bookId));
      setAnnotations((prev) => prev.filter((a) => a.bookId !== bookId));
      setProgressMap((prev) => {
        const next = { ...prev };
        delete next[bookId];
        return next;
      });
      setStatusMessage(t.bookshelf.removedToast);
    },
    [t]
  );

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

  const handleRecordReadingSession = useCallback(
    (book: Book, durationSeconds: number, chapterTitle: string) => {
      if (durationSeconds < 10) return;
      const now = Date.now();
      const dateKey = toDateKey();
      setStats((prev) => {
        const nextDaily = {
          ...prev.dailySeconds,
          [dateKey]: (prev.dailySeconds[dateKey] ?? 0) + durationSeconds,
        };
        const checkInSet = new Set(prev.checkInDates);
        checkInSet.add(dateKey);

        const newSession: ReadingSession = {
          id: `sess-${now}-${Math.random().toString(36).slice(2, 6)}`,
          bookId: book.id,
          bookTitle: book.title,
          bookAuthor: book.author,
          bookFormat: book.format,
          coverColor: book.coverColor,
          coverAccent: book.coverAccent,
          chapterTitle,
          durationSeconds,
          endedAt: now,
          dateKey,
        };

        const nextStats: ReadingStats = {
          dailySeconds: nextDaily,
          checkInDates: Array.from(checkInSet),
          sessions: [newSession, ...prev.sessions].slice(0, 60),
        };
        saveReadingStats(nextStats);
        return nextStats;
      });
    },
    []
  );

  const handleCheckInToday = useCallback(() => {
    const todayKey = toDateKey();
    setStats((prev) => {
      if (prev.checkInDates.includes(todayKey)) return prev;
      const nextStats: ReadingStats = {
        ...prev,
        checkInDates: [...prev.checkInDates, todayKey],
      };
      saveReadingStats(nextStats);
      return nextStats;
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

  const handleUpdatePreferences = useCallback((patch: Partial<AppPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      saveAppPreferences(next);
      return next;
    });
  }, []);

  const handleUpdateBookMeta = useCallback(
    async (bookId: string, patch: Partial<Pick<Book, 'isFavorite' | 'isFinished'>>) => {
      const updated = await updateBookMeta(bookId, patch);
      setBooks(updated);
    },
    []
  );

  const isReaderActive = Boolean(activeBook && activeContent);
  const statusBarStyle = isReaderActive
    ? (READER_THEMES[settings.theme] ?? READER_THEMES.paper).isDark
      ? 'light'
      : 'dark'
    : chrome.isDark
    ? 'light'
    : 'dark';

  const tabTrackTranslateX = tabProgress.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, -viewportWidth, -viewportWidth * 2],
    extrapolate: 'clamp',
  });

  if (loading) {
    return (
      <SafeAreaProvider>
        <View style={[styles.loader, { backgroundColor: chrome.groupedBg }]}>
          <ActivityIndicator size="large" color={chrome.accentFill} />
          <Text style={[styles.loaderText, { color: chrome.secondaryLabel }]}>
            {t.bookshelf.loadingShelf}
          </Text>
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
          language={preferences.language}
          onBack={() => {
            setActiveBook(null);
            setActiveContent(null);
          }}
          onUpdateProgress={handleUpdateProgress}
          onRecordReadingSession={(durationSeconds, chapterTitle) =>
            handleRecordReadingSession(activeBook, durationSeconds, chapterTitle)
          }
          onToggleBookmark={handleToggleBookmark}
          onDeleteBookmark={handleDeleteBookmark}
          onSaveAnnotation={handleSaveAnnotation}
          onDeleteAnnotation={handleDeleteAnnotation}
          onUpdateSettings={handleUpdateSettings}
        />
      ) : (
        <View
          style={[styles.mainShell, { backgroundColor: chrome.groupedBg }]}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0 && Math.abs(w - shellWidth) > 1) {
              setShellWidth(w);
            }
          }}
        >
          {/* Smooth 60fps Horizontal Sliding Tab Viewport (content extends behind Liquid Glass bar!) */}
          <View style={styles.tabViewport}>
            <Animated.View
              style={[
                styles.tabTrack,
                {
                  width: viewportWidth * 3,
                  transform: [{ translateX: tabTrackTranslateX }],
                },
              ]}
            >
              <View
                style={[styles.tabPage, { width: viewportWidth }]}
                pointerEvents={activeTab === 'bookshelf' ? 'auto' : 'none'}
              >
                <BookshelfScreen
                  books={books}
                  progressMap={progressMap}
                  bookmarks={bookmarks}
                  annotations={annotations}
                  stats={stats}
                  dailyGoalMinutes={preferences.dailyGoalMinutes}
                  chrome={chrome}
                  language={preferences.language}
                  importing={importing}
                  statusMessage={statusMessage}
                  onDismissStatus={() => setStatusMessage(null)}
                  onImportBook={handleImportBook}
                  onOpenBook={handleOpenBook}
                  onDeleteBook={handleDeleteBook}
                  onUpdateBookMeta={handleUpdateBookMeta}
                  onJumpToStats={() => setActiveTab('stats')}
                />
              </View>

              <View
                style={[styles.tabPage, { width: viewportWidth }]}
                pointerEvents={activeTab === 'stats' ? 'auto' : 'none'}
              >
                <StatsScreen
                  books={books}
                  annotations={annotations}
                  stats={stats}
                  dailyGoalMinutes={preferences.dailyGoalMinutes}
                  chrome={chrome}
                  language={preferences.language}
                  onCheckInToday={handleCheckInToday}
                  onOpenBookById={handleOpenBookById}
                  onJumpToSettings={() => setActiveTab('settings')}
                />
              </View>

              <View
                style={[styles.tabPage, { width: viewportWidth }]}
                pointerEvents={activeTab === 'settings' ? 'auto' : 'none'}
              >
                <SettingsScreen
                  preferences={preferences}
                  chrome={chrome}
                  onUpdatePreferences={handleUpdatePreferences}
                />
              </View>
            </Animated.View>
          </View>

          <BottomTabBar
            activeTab={activeTab}
            chrome={chrome}
            language={preferences.language}
            onSelectTab={setActiveTab}
            tabProgress={tabProgress}
          />
        </View>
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
  mainShell: {
    flex: 1,
    position: 'relative',
  },
  tabViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  tabTrack: {
    flex: 1,
    flexDirection: 'row',
  },
  tabPage: {
    flex: 1,
    height: '100%',
  },
});
