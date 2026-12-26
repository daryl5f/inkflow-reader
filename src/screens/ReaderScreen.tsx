import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  GestureResponderEvent,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnnotationModal } from '../components/AnnotationModal';
import { PdfOriginalViewer } from '../components/PdfOriginalViewer';
import { ReaderDrawerModal } from '../components/ReaderDrawerModal';
import { ReaderSettingsModal } from '../components/ReaderSettingsModal';
import { SearchModal } from '../components/SearchModal';
import { TtsControlBar } from '../components/TtsControlBar';
import { READER_THEMES, resolveFontFamily } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { speakText, stopSpeaking } from '../services/ttsService';
import {
  Annotation,
  AppLanguage,
  Book,
  BookContent,
  Bookmark,
  ContentBlock,
  HighlightColor,
  ReaderSettings,
  ReadingProgress,
} from '../types/book';
import { estimateRemainingMinutes } from '../utils/badges';
import { shareBookAnnotations, shareSingleQuote } from '../utils/exportNotes';
import { paginateChapterBlocks } from '../utils/pagination';

interface ReaderScreenProps {
  book: Book;
  content: BookContent;
  initialProgress?: ReadingProgress;
  bookmarks: Bookmark[];
  annotations: Annotation[];
  settings: ReaderSettings;
  language?: AppLanguage;
  onBack: () => void;
  onUpdateProgress: (progress: ReadingProgress) => void;
  onRecordReadingSession?: (durationSeconds: number, chapterTitle: string) => void;
  onToggleBookmark: (chapterIndex: number, chapterTitle: string, excerpt: string) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  onSaveAnnotation: (payload: {
    existingId?: string;
    chapterIndex: number;
    chapterTitle: string;
    blockIndex: number;
    quote: string;
    note: string;
    color: HighlightColor;
  }) => void;
  onDeleteAnnotation: (annotationId: string) => void;
  onUpdateSettings: (patch: Partial<ReaderSettings>) => void;
}

const TTS_RATES = [0.75, 1.0, 1.25, 1.5, 2.0];
const SLEEP_TIMER_PRESETS: (number | null)[] = [null, 15, 30, 60];

export const ReaderScreen: React.FC<ReaderScreenProps> = ({
  book,
  content,
  initialProgress,
  bookmarks,
  annotations,
  settings,
  language = 'zh',
  onBack,
  onUpdateProgress,
  onRecordReadingSession,
  onToggleBookmark,
  onDeleteBookmark,
  onSaveAnnotation,
  onDeleteAnnotation,
  onUpdateSettings,
}) => {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const theme = READER_THEMES[settings.theme];
  const t = TRANSLATIONS[language];
  const fontFamily = resolveFontFamily(settings.fontFamily);
  const bodyWeight = (settings.fontWeight ?? 'regular') === 'medium' ? '500' : '400';

  const chapters = content.chapters;
  const maxChapterIdx = Math.max(0, chapters.length - 1);

  const [chapterIndex, setChapterIndex] = useState(
    Math.min(initialProgress?.chapterIndex ?? 0, maxChapterIdx)
  );
  const [pageIndex, setPageIndex] = useState(initialProgress?.pageIndex ?? 0);
  const [showChrome, setShowChrome] = useState(true);
  const [pdfViewMode, setPdfViewMode] = useState<'original' | 'reflow'>('reflow');
  const [autoScrolling, setAutoScrolling] = useState(false);

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [drawerInitialTab, setDrawerInitialTab] = useState<'toc' | 'bookmarks' | 'notes'>('toc');
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const [focusedBlockIndex, setFocusedBlockIndex] = useState<number | null>(null);

  const [selectedBlockForNote, setSelectedBlockForNote] = useState<{
    blockIndex: number;
    quote: string;
    existing: Annotation | null;
  } | null>(null);

  // TTS & Sleep Timer state
  const [ttsActive, setTtsActive] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsBlockIndex, setTtsBlockIndex] = useState(0);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);

  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const scrollOffsetRef = useRef(0);
  const scrollContentHeightRef = useRef(0);
  const scrollViewportHeightRef = useRef(height);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const ttsPlayingRef = useRef(false);
  const chapterIndexRef = useRef(chapterIndex);
  const settingsRef = useRef(settings);
  const sessionStartRef = useRef(Date.now());
  const recordSessionRef = useRef(onRecordReadingSession);

  useEffect(() => {
    recordSessionRef.current = onRecordReadingSession;
  }, [onRecordReadingSession]);

  useEffect(() => {
    ttsPlayingRef.current = ttsPlaying;
  }, [ttsPlaying]);

  useEffect(() => {
    chapterIndexRef.current = chapterIndex;
  }, [chapterIndex]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  // Track real active reading time and persist on exit or every 60s
  useEffect(() => {
    sessionStartRef.current = Date.now();

    const flush = () => {
      const elapsedSec = Math.floor((Date.now() - sessionStartRef.current) / 1000);
      if (elapsedSec >= 15) {
        const chTitle = chapters[chapterIndexRef.current]?.title ?? book.title;
        recordSessionRef.current?.(elapsedSec, chTitle);
        sessionStartRef.current = Date.now();
      }
    };

    const interval = setInterval(flush, 60_000);
    return () => {
      clearInterval(interval);
      flush();
      stopSpeaking();
    };
  }, [book.title, chapters]);

  // TTS Sleep Timer countdown
  useEffect(() => {
    if (!ttsPlaying || sleepTimerMinutes === null) return undefined;
    const timer = setInterval(() => {
      setSleepTimerMinutes((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          stopSpeaking();
          setTtsPlaying(false);
          ttsPlayingRef.current = false;
          return null;
        }
        return prev - 1;
      });
    }, 60_000);
    return () => clearInterval(timer);
  }, [ttsPlaying, sleepTimerMinutes]);

  // Auto-scroll effect in Scroll Mode
  useEffect(() => {
    if (!autoScrolling || settings.readingMode !== 'scroll') return undefined;
    const timer = setInterval(() => {
      const maxY = Math.max(0, scrollContentHeightRef.current - scrollViewportHeightRef.current);
      if (scrollOffsetRef.current >= maxY - 4) {
        setAutoScrolling(false);
        return;
      }
      const nextY = scrollOffsetRef.current + 2.2;
      scrollOffsetRef.current = nextY;
      scrollRef.current?.scrollTo({ y: nextY, animated: false });
    }, 45);
    return () => clearInterval(timer);
  }, [autoScrolling, settings.readingMode]);

  const currentChapter = chapters[chapterIndex] ?? chapters[0];

  const bookBookmarks = useMemo(
    () => bookmarks.filter((bm) => bm.bookId === book.id),
    [bookmarks, book.id]
  );

  const bookAnnotations = useMemo(
    () => annotations.filter((a) => a.bookId === book.id),
    [annotations, book.id]
  );

  const chapterAnnotationsMap = useMemo(() => {
    const map = new Map<number, Annotation>();
    for (const ann of bookAnnotations) {
      if (ann.chapterIndex === chapterIndex) {
        map.set(ann.blockIndex, ann);
      }
    }
    return map;
  }, [bookAnnotations, chapterIndex]);

  const isCurrentChapterBookmarked = useMemo(
    () => bookBookmarks.some((bm) => bm.chapterIndex === chapterIndex),
    [bookBookmarks, chapterIndex]
  );

  const computePagesForChapter = useCallback(
    (chIdx: number) => {
      const ch = chapters[chIdx];
      if (!ch) return [[]];
      const effectiveWidth = Math.min(width, 720);
      return paginateChapterBlocks(
        ch.blocks,
        effectiveWidth,
        height - insets.top - insets.bottom,
        settings.fontSize,
        settings.lineHeight,
        settings.paragraphSpacing,
        settings.horizontalPadding
      );
    },
    [
      chapters,
      width,
      height,
      insets.top,
      insets.bottom,
      settings.fontSize,
      settings.lineHeight,
      settings.paragraphSpacing,
      settings.horizontalPadding,
    ]
  );

  const pages = useMemo(
    () => computePagesForChapter(chapterIndex),
    [computePagesForChapter, chapterIndex]
  );

  const safePageIndex = Math.min(pageIndex, Math.max(0, pages.length - 1));

  // Estimated remaining minutes across remaining chapters
  const remainingMinutes = useMemo(() => {
    let wordsLeft = 0;
    const currentRatio =
      settings.readingMode === 'paged' && pages.length > 0
        ? Math.max(0, 1 - (safePageIndex + 1) / pages.length)
        : 0.5;
    wordsLeft += Math.round((currentChapter?.wordCount ?? 0) * currentRatio);
    for (let i = chapterIndex + 1; i < chapters.length; i += 1) {
      wordsLeft += chapters[i].wordCount;
    }
    return estimateRemainingMinutes(wordsLeft);
  }, [chapters, chapterIndex, currentChapter, pages.length, safePageIndex, settings.readingMode]);

  useEffect(() => {
    if (!currentChapter) return;
    const chapterFraction =
      settings.readingMode === 'paged' && pages.length > 0
        ? (safePageIndex + 1) / pages.length
        : 0.5;
    const rawPercent = ((chapterIndex + chapterFraction) / Math.max(1, chapters.length)) * 100;
    const percent = Math.min(100, Math.max(1, Math.round(rawPercent)));

    onUpdateProgress({
      bookId: book.id,
      chapterIndex,
      pageIndex: safePageIndex,
      scrollOffset: 0,
      percent,
      updatedAt: Date.now(),
    });
  }, [
    book.id,
    chapterIndex,
    safePageIndex,
    pages.length,
    chapters.length,
    settings.readingMode,
    currentChapter,
    onUpdateProgress,
  ]);

  const goToChapter = useCallback(
    (nextIndex: number, targetPage = 0, targetBlock: number | null = null) => {
      const clamped = Math.max(0, Math.min(maxChapterIdx, nextIndex));
      setChapterIndex(clamped);
      setPageIndex(targetPage);
      setFocusedBlockIndex(targetBlock);
      setAutoScrolling(false);
      scrollOffsetRef.current = 0;
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    },
    [maxChapterIdx]
  );

  const handlePrevPage = useCallback(() => {
    if (settings.readingMode === 'scroll') {
      const step = Math.max(240, scrollViewportHeightRef.current * 0.78);
      if (scrollOffsetRef.current <= 12 && chapterIndex > 0) {
        goToChapter(chapterIndex - 1, 0);
      } else {
        const nextY = Math.max(0, scrollOffsetRef.current - step);
        scrollOffsetRef.current = nextY;
        scrollRef.current?.scrollTo({ y: nextY, animated: true });
      }
      return;
    }

    if (safePageIndex > 0) {
      setPageIndex(safePageIndex - 1);
    } else if (chapterIndex > 0) {
      const prevPages = computePagesForChapter(chapterIndex - 1);
      goToChapter(chapterIndex - 1, Math.max(0, prevPages.length - 1));
    }
  }, [settings.readingMode, safePageIndex, chapterIndex, computePagesForChapter, goToChapter]);

  const handleNextPage = useCallback(() => {
    if (settings.readingMode === 'scroll') {
      const step = Math.max(240, scrollViewportHeightRef.current * 0.78);
      const maxY = Math.max(0, scrollContentHeightRef.current - scrollViewportHeightRef.current);
      if (scrollOffsetRef.current >= maxY - 12 && chapterIndex < maxChapterIdx) {
        goToChapter(chapterIndex + 1, 0);
      } else {
        const nextY = Math.min(maxY, scrollOffsetRef.current + step);
        scrollOffsetRef.current = nextY;
        scrollRef.current?.scrollTo({ y: nextY, animated: true });
      }
      return;
    }

    if (safePageIndex + 1 < pages.length) {
      setPageIndex(safePageIndex + 1);
    } else if (chapterIndex < maxChapterIdx) {
      goToChapter(chapterIndex + 1, 0);
    }
  }, [settings.readingMode, safePageIndex, pages.length, chapterIndex, maxChapterIdx, goToChapter]);

  /**
   * 3-Zone Reading Canvas Tap Handler:
   * - Left 28%: Previous page (and hides toolbars if open)
   * - Center 44%: Toggle top & bottom toolbars (HUD Chrome)
   * - Right 28%: Next page (and hides toolbars if open)
   */
  const handleCanvasTap = useCallback(
    (event: GestureResponderEvent) => {
      if (autoScrolling) {
        setAutoScrolling(false);
        return;
      }

      const tapX = event.nativeEvent.pageX ?? width / 2;
      const ratio = width > 0 ? tapX / width : 0.5;
      const tapPagingEnabled = settings.tapToTurnPage ?? true;

      if (tapPagingEnabled && ratio < 0.28) {
        if (showChrome) setShowChrome(false);
        handlePrevPage();
      } else if (tapPagingEnabled && ratio > 0.72) {
        if (showChrome) setShowChrome(false);
        handleNextPage();
      } else {
        setShowChrome((prev) => !prev);
      }
    },
    [autoScrolling, width, settings.tapToTurnPage, showChrome, handlePrevPage, handleNextPage]
  );

  // Horizontal swipe gesture for Paged Mode
  const handleTouchStart = useCallback((e: GestureResponderEvent) => {
    touchStartRef.current = {
      x: e.nativeEvent.pageX,
      y: e.nativeEvent.pageY,
    };
  }, []);

  const handleTouchEnd = useCallback(
    (e: GestureResponderEvent) => {
      if (settings.readingMode !== 'paged' || !touchStartRef.current) return;
      const dx = e.nativeEvent.pageX - touchStartRef.current.x;
      const dy = e.nativeEvent.pageY - touchStartRef.current.y;
      touchStartRef.current = null;

      if (Math.abs(dx) >= 48 && Math.abs(dy) < 50) {
        if (showChrome) setShowChrome(false);
        if (dx < 0) {
          handleNextPage();
        } else {
          handlePrevPage();
        }
      }
    },
    [settings.readingMode, showChrome, handleNextPage, handlePrevPage]
  );

  const handleScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
    scrollContentHeightRef.current = e.nativeEvent.contentSize.height;
    scrollViewportHeightRef.current = e.nativeEvent.layoutMeasurement.height;
  }, []);

  const speakBlockAt = useCallback(
    (chIdx: number, bIdx: number) => {
      const ch = chapters[chIdx];
      if (!ch) return;

      let cursor = bIdx;
      while (cursor < ch.blocks.length) {
        const blk = ch.blocks[cursor];
        if (blk.type !== 'divider' && blk.type !== 'image' && blk.text.trim().length > 0) {
          break;
        }
        cursor += 1;
      }

      if (cursor >= ch.blocks.length) {
        if (settingsRef.current.ttsAutoNextChapter && chIdx + 1 < chapters.length) {
          const nextCh = chIdx + 1;
          setChapterIndex(nextCh);
          setPageIndex(0);
          setTtsBlockIndex(0);
          speakBlockAt(nextCh, 0);
        } else {
          setTtsPlaying(false);
        }
        return;
      }

      const block = ch.blocks[cursor];
      if (block.type === 'divider' || block.type === 'image') return;

      setTtsBlockIndex(cursor);
      setTtsActive(true);
      setTtsPlaying(true);
      ttsPlayingRef.current = true;

      speakText(block.text, {
        rate: settingsRef.current.ttsRate,
        pitch: settingsRef.current.ttsPitch,
        onDone: () => {
          if (!ttsPlayingRef.current) return;
          speakBlockAt(chapterIndexRef.current, cursor + 1);
        },
        onError: () => {
          setTtsPlaying(false);
          ttsPlayingRef.current = false;
        },
      });
    },
    [chapters]
  );

  const handleToggleTtsFromHeader = () => {
    if (ttsActive && ttsPlaying) {
      stopSpeaking();
      setTtsPlaying(false);
      ttsPlayingRef.current = false;
      return;
    }
    if (book.format === 'pdf' && pdfViewMode === 'original') {
      setPdfViewMode('reflow');
    }
    speakBlockAt(chapterIndex, ttsActive ? ttsBlockIndex : 0);
  };

  const handleStopTts = () => {
    stopSpeaking();
    setTtsPlaying(false);
    setTtsActive(false);
    setSleepTimerMinutes(null);
    ttsPlayingRef.current = false;
  };

  const handleToggleTtsPlay = () => {
    if (ttsPlaying) {
      stopSpeaking();
      setTtsPlaying(false);
      ttsPlayingRef.current = false;
    } else {
      speakBlockAt(chapterIndex, ttsBlockIndex);
    }
  };

  const handleCycleTtsRate = () => {
    const idx = TTS_RATES.findIndex((r) => Math.abs(r - settings.ttsRate) < 0.05);
    const nextRate = TTS_RATES[(idx + 1) % TTS_RATES.length];
    onUpdateSettings({ ttsRate: nextRate });
    if (ttsPlaying) {
      settingsRef.current = { ...settingsRef.current, ttsRate: nextRate };
      speakBlockAt(chapterIndex, ttsBlockIndex);
    }
  };

  const handleCycleSleepTimer = () => {
    const idx = SLEEP_TIMER_PRESETS.indexOf(sleepTimerMinutes);
    const next = SLEEP_TIMER_PRESETS[(idx + 1) % SLEEP_TIMER_PRESETS.length];
    setSleepTimerMinutes(next);
  };

  const handleJumpToBlock = (targetChapterIdx: number, targetBlockIdx: number) => {
    if (book.format === 'pdf' && pdfViewMode === 'original') {
      setPdfViewMode('reflow');
    }
    if (settings.readingMode === 'paged') {
      const computedPages = computePagesForChapter(targetChapterIdx);
      const foundPage = computedPages.findIndex((p) =>
        p.some((item) => item.blockIndex === targetBlockIdx)
      );
      goToChapter(targetChapterIdx, foundPage >= 0 ? foundPage : 0, targetBlockIdx);
      return;
    }
    goToChapter(targetChapterIdx, 0, targetBlockIdx);
  };

  const openNoteEditor = (blockIndex: number, block: ContentBlock) => {
    if (block.type === 'divider' || block.type === 'image') return;
    setSelectedBlockForNote({
      blockIndex,
      quote: block.text,
      existing: chapterAnnotationsMap.get(blockIndex) ?? null,
    });
  };

  const renderBlock = (block: ContentBlock, blockIndex: number) => {
    if (block.type === 'divider') {
      return (
        <View
          key={`blk-${blockIndex}`}
          style={[styles.divider, { backgroundColor: theme.border }]}
        />
      );
    }

    if (block.type === 'image') {
      return (
        <Pressable
          key={`blk-${blockIndex}`}
          onPress={handleCanvasTap}
          style={[styles.imageBlockWrap, { marginBottom: settings.paragraphSpacing }]}
        >
          <Image
            source={{ uri: block.uri }}
            style={[styles.comicImage, { height: Math.max(360, height * 0.68) }]}
            resizeMode="contain"
          />
          {block.caption ? (
            <Text style={[styles.imageCaption, { color: theme.textSecondary }]}>
              {block.caption}
            </Text>
          ) : null}
        </Pressable>
      );
    }

    const annotation = chapterAnnotationsMap.get(blockIndex);
    const isTtsSpeaking = ttsActive && ttsBlockIndex === blockIndex;
    const isSearchFocused = focusedBlockIndex === blockIndex;

    const highlightBg = annotation
      ? theme.highlights[annotation.color].bg
      : isTtsSpeaking
      ? theme.ttsActiveBg
      : isSearchFocused
      ? theme.accentSoft
      : 'transparent';

    const leftBorderColor = annotation
      ? theme.highlights[annotation.color].border
      : isTtsSpeaking
      ? theme.accent
      : 'transparent';

    const commonLineHeight = Math.round(settings.fontSize * settings.lineHeight);
    const indentPrefix = settings.firstLineIndent ? '\u3000\u3000' : '';
    const alignStyle = settings.textAlign === 'justify' ? 'justify' : 'left';

    const renderInnerContent = () => {
      if (block.type === 'heading') {
        const scale = block.level === 1 ? 1.42 : block.level === 2 ? 1.24 : 1.1;
        return (
          <Text
            accessibilityRole="header"
            style={[
              styles.headingText,
              {
                color: theme.text,
                fontSize: Math.round(settings.fontSize * scale),
                lineHeight: Math.round(settings.fontSize * scale * 1.38),
                fontFamily,
              },
            ]}
          >
            {block.text}
          </Text>
        );
      }

      if (block.type === 'quote') {
        return (
          <View
            style={[
              styles.quoteBlock,
              {
                borderLeftColor: theme.accent,
                backgroundColor: theme.surface,
              },
            ]}
          >
            <Text
              style={{
                color: theme.textSecondary,
                fontSize: settings.fontSize - 1,
                lineHeight: commonLineHeight,
                fontStyle: 'italic',
                fontFamily,
                textAlign: alignStyle,
              }}
            >
              {block.text}
            </Text>
          </View>
        );
      }

      if (block.type === 'code') {
        return (
          <View
            style={[
              styles.codeBlock,
              { backgroundColor: theme.codeBg, borderColor: theme.border },
            ]}
          >
            {block.language ? (
              <Text style={[styles.codeLang, { color: theme.textSecondary }]}>
                {block.language}
              </Text>
            ) : null}
            <Text
              style={[
                styles.codeText,
                {
                  color: theme.text,
                  fontSize: Math.max(12, settings.fontSize - 4),
                },
              ]}
            >
              {block.text}
            </Text>
          </View>
        );
      }

      if (block.type === 'list_item') {
        return (
          <View style={styles.listItemRow}>
            <Text
              style={{
                color: theme.accent,
                fontSize: settings.fontSize,
                lineHeight: commonLineHeight,
                fontWeight: '700',
                minWidth: 20,
              }}
            >
              {block.ordered ? `${block.index ?? 1}.` : '•'}
            </Text>
            <Text
              style={{
                flex: 1,
                color: theme.text,
                fontSize: settings.fontSize,
                lineHeight: commonLineHeight,
                fontWeight: bodyWeight,
                fontFamily,
                textAlign: alignStyle,
              }}
            >
              {block.text}
            </Text>
          </View>
        );
      }

      if (block.runs && block.runs.length > 0) {
        return (
          <Text
            style={{
              color: theme.text,
              fontSize: settings.fontSize,
              lineHeight: commonLineHeight,
              fontWeight: bodyWeight,
              fontFamily,
              textAlign: alignStyle,
            }}
          >
            {indentPrefix}
            {block.runs.map((run, rIdx) => (
              <Text
                key={rIdx}
                style={[
                  run.bold && { fontWeight: '700' },
                  run.italic && { fontStyle: 'italic' },
                  run.code && {
                    backgroundColor: theme.codeBg,
                    color: theme.accent,
                    fontFamily: resolveFontFamily('mono'),
                    fontSize: Math.max(13, settings.fontSize - 2),
                  },
                ]}
              >
                {run.text}
              </Text>
            ))}
          </Text>
        );
      }

      return (
        <Text
          style={{
            color: theme.text,
            fontSize: settings.fontSize,
            lineHeight: commonLineHeight,
            fontWeight: bodyWeight,
            fontFamily,
            textAlign: alignStyle,
          }}
        >
          {indentPrefix}
          {block.text}
        </Text>
      );
    };

    return (
      <Pressable
        key={`blk-${blockIndex}`}
        onPress={handleCanvasTap}
        onLongPress={() => openNoteEditor(blockIndex, block)}
        delayLongPress={300}
        style={[
          styles.blockWrapper,
          {
            marginBottom: settings.paragraphSpacing,
            backgroundColor: highlightBg,
            borderLeftColor: leftBorderColor,
            borderLeftWidth: annotation || isTtsSpeaking ? 3 : 0,
            paddingHorizontal: annotation || isTtsSpeaking || isSearchFocused ? 12 : 0,
            paddingVertical: annotation || isTtsSpeaking || isSearchFocused ? 8 : 0,
          },
        ]}
      >
        {renderInnerContent()}
        {annotation?.note ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => openNoteEditor(blockIndex, block)}
            style={[
              styles.inlineNotePill,
              { backgroundColor: theme.elevatedSurface, borderColor: theme.border },
            ]}
          >
            <Ionicons name="create-outline" size={14} color={theme.accent} />
            <Text style={[styles.inlineNoteText, { color: theme.textSecondary }]} numberOfLines={2}>
              {annotation.note}
            </Text>
          </TouchableOpacity>
        ) : null}
      </Pressable>
    );
  };

  const chapterProgressPercent = Math.round(
    ((chapterIndex + 1) / Math.max(1, chapters.length)) * 100
  );
  const dimmerAlpha = Math.max(0, Math.min(0.6, 1 - (settings.brightness ?? 1)));

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      {/* Top Toolbar */}
      {showChrome ? (
        <View
          style={[
            styles.topBar,
            {
              paddingTop: Math.max(insets.top, 8),
              backgroundColor: theme.surface,
              borderBottomColor: theme.border,
            },
          ]}
        >
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t.tabs.bookshelf}
            onPress={onBack}
            style={styles.topIconBtn}
          >
            <Ionicons name="chevron-back" size={24} color={theme.text} />
          </TouchableOpacity>

          <Pressable
            accessibilityRole="button"
            onPress={() => setShowChrome(false)}
            style={styles.topCenter}
          >
            <Text style={[styles.topBookTitle, { color: theme.text }]} numberOfLines={1}>
              {book.title}
            </Text>
            <Text
              style={[styles.topChapterTitle, { color: theme.textSecondary }]}
              numberOfLines={1}
            >
              {currentChapter?.title ?? ''}
            </Text>
          </Pressable>

          <View style={styles.topRightActions}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.searchPlaceholder}
              onPress={() => setSearchVisible(true)}
              style={styles.topIconBtn}
            >
              <Ionicons name="search-outline" size={21} color={theme.text} />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.listen}
              onPress={handleToggleTtsFromHeader}
              style={styles.topIconBtn}
            >
              <Ionicons
                name={ttsPlaying ? 'volume-high' : 'headset-outline'}
                size={21}
                color={ttsActive ? theme.accent : theme.text}
              />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.drawerBookmarks}
              accessibilityState={{ selected: isCurrentChapterBookmarked }}
              onPress={() => {
                if (!currentChapter) return;
                const firstPara =
                  currentChapter.blocks.find((b) => b.type === 'paragraph')?.text ??
                  currentChapter.title;
                onToggleBookmark(chapterIndex, currentChapter.title, firstPara.slice(0, 80));
              }}
              style={styles.topIconBtn}
            >
              <Ionicons
                name={isCurrentChapterBookmarked ? 'bookmark' : 'bookmark-outline'}
                size={21}
                color={isCurrentChapterBookmarked ? theme.accent : theme.text}
              />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        /* Ultra-minimal quiet header in immersive full-screen mode */
        <View
          style={[
            styles.minimalStatusBar,
            { paddingTop: Math.max(insets.top, 6), paddingHorizontal: settings.horizontalPadding },
          ]}
        >
          <Text style={[styles.minimalText, { color: theme.textSecondary }]} numberOfLines={1}>
            {currentChapter?.title}
          </Text>
          <Text style={[styles.minimalPercent, { color: theme.textSecondary }]}>
            {settings.readingMode === 'paged'
              ? `${safePageIndex + 1}/${pages.length}`
              : `${chapterProgressPercent}%`}
          </Text>
        </View>
      )}

      {/* Apple-style Segmented Control for PDF Dual Mode */}
      {showChrome && book.format === 'pdf' && content.pdfBase64 ? (
        <View
          style={[
            styles.pdfModeWrap,
            { backgroundColor: theme.surface, borderBottomColor: theme.border },
          ]}
        >
          <View style={[styles.pdfSegmentTrack, { backgroundColor: theme.segmentTrack }]}>
            {[
              { id: 'original' as const, icon: 'document-outline' as const, label: t.reader.originalPdf },
              { id: 'reflow' as const, icon: 'reader-outline' as const, label: t.reader.reflowText },
            ].map((mode) => {
              const active = pdfViewMode === mode.id;
              return (
                <TouchableOpacity
                  key={mode.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setPdfViewMode(mode.id)}
                  style={[
                    styles.pdfModeBtn,
                    active && [
                      styles.pdfModeBtnActive,
                      { backgroundColor: theme.segmentSelected },
                    ],
                  ]}
                >
                  <Ionicons
                    name={mode.icon}
                    size={15}
                    color={active ? theme.text : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.pdfModeText,
                      {
                        color: active ? theme.text : theme.textSecondary,
                        fontWeight: active ? '600' : '500',
                      },
                    ]}
                  >
                    {mode.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Main Reading Canvas with full-width 3-Zone Tap & Swipe Support */}
      <Pressable
        onPress={handleCanvasTap}
        style={styles.fullWidthStage}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <View style={styles.canvasWrap}>
        {book.format === 'pdf' && pdfViewMode === 'original' && content.pdfBase64 ? (
          <PdfOriginalViewer
            pdfBase64={content.pdfBase64}
            pageNumber={chapterIndex + 1}
            totalPages={chapters.length}
            themeId={settings.theme}
            language={language}
            onSwitchToReflow={() => setPdfViewMode('reflow')}
          />
        ) : settings.readingMode === 'scroll' ? (
          <ScrollView
            ref={scrollRef}
            onScroll={handleScroll}
            scrollEventThrottle={32}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollBody,
              {
                paddingHorizontal: settings.horizontalPadding,
                paddingBottom: 96,
              },
            ]}
          >
            <Pressable onPress={handleCanvasTap} style={styles.tapFill}>
              {currentChapter?.blocks.map((block, idx) => renderBlock(block, idx))}
            </Pressable>

            {/* Chapter Navigation Footer */}
            <View style={[styles.chapterFooter, { borderTopColor: theme.border }]}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.reader.prevChapter}
                disabled={chapterIndex <= 0}
                onPress={() => goToChapter(chapterIndex - 1)}
                style={[
                  styles.chapterNavBtn,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    opacity: chapterIndex <= 0 ? 0.4 : 1,
                  },
                ]}
              >
                <Ionicons name="chevron-back" size={18} color={theme.text} />
                <Text style={[styles.chapterNavText, { color: theme.text }]}>
                  {t.reader.prevChapter}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.reader.nextChapter}
                disabled={chapterIndex >= maxChapterIdx}
                onPress={() => goToChapter(chapterIndex + 1)}
                style={[
                  styles.chapterNavBtn,
                  {
                    backgroundColor: theme.accentFill,
                    borderColor: theme.accentFill,
                    opacity: chapterIndex >= maxChapterIdx ? 0.4 : 1,
                  },
                ]}
              >
                <Text style={[styles.chapterNavText, { color: '#FFFFFF' }]}>
                  {t.reader.nextChapter}
                </Text>
                <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </ScrollView>
        ) : (
          /* Paged Mode: Full-screen tap zones + swipe left/right */
          <Pressable onPress={handleCanvasTap} style={styles.pagedContainer}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.pagedContent,
                { paddingHorizontal: settings.horizontalPadding },
              ]}
            >
              {(pages[safePageIndex] ?? []).map((item) =>
                renderBlock(item.block, item.blockIndex)
              )}
            </ScrollView>

            {/* Quiet bottom footer in Paged mode */}
            <View
              style={[
                styles.pagedFooterBar,
                {
                  paddingBottom: showChrome ? 8 : Math.max(insets.bottom, 10),
                  paddingHorizontal: settings.horizontalPadding,
                },
              ]}
            >
              <Text style={[styles.pagedFooterText, { color: theme.textSecondary }]}>
                {t.reader.remainingMins(remainingMinutes)}
              </Text>
              <Text style={[styles.pagedFooterText, { color: theme.textSecondary }]}>
                {safePageIndex + 1} / {pages.length} · {chapterIndex + 1}/{chapters.length}
              </Text>
            </View>
          </Pressable>
        )}
        </View>
      </Pressable>

      {/* Floating TTS Player */}
      {ttsActive ? (
        <View style={styles.ttsWrap}>
          <TtsControlBar
            isPlaying={ttsPlaying}
            currentBlockIndex={ttsBlockIndex}
            totalBlocks={currentChapter?.blocks.length ?? 1}
            rate={settings.ttsRate}
            autoNextChapter={settings.ttsAutoNextChapter}
            sleepTimerMinutes={sleepTimerMinutes}
            themeId={settings.theme}
            language={language}
            onTogglePlay={handleToggleTtsPlay}
            onPrev={() => speakBlockAt(chapterIndex, Math.max(0, ttsBlockIndex - 1))}
            onNext={() => speakBlockAt(chapterIndex, ttsBlockIndex + 1)}
            onCycleRate={handleCycleTtsRate}
            onCycleSleepTimer={handleCycleSleepTimer}
            onToggleAutoNext={() =>
              onUpdateSettings({ ttsAutoNextChapter: !settings.ttsAutoNextChapter })
            }
            onStop={handleStopTts}
          />
        </View>
      ) : null}

      {/* Bottom Toolbar */}
      {showChrome ? (
        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom: Math.max(insets.bottom, 10),
              backgroundColor: theme.surface,
              borderTopColor: theme.border,
            },
          ]}
        >
          <View style={styles.progressBarRow}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.prevChapter}
              disabled={chapterIndex <= 0}
              onPress={() => goToChapter(chapterIndex - 1)}
              style={styles.scrubActionBtn}
            >
              <Text
                style={[
                  styles.scrubBtn,
                  {
                    color: theme.textSecondary,
                    opacity: chapterIndex <= 0 ? 0.35 : 1,
                  },
                ]}
              >
                {t.reader.prevChapter}
              </Text>
            </TouchableOpacity>

            <View style={styles.scrubCenter}>
              <View style={[styles.scrubTrack, { backgroundColor: theme.segmentTrack }]}>
                <View
                  style={[
                    styles.scrubFill,
                    { backgroundColor: theme.accentFill, width: `${chapterProgressPercent}%` },
                  ]}
                />
              </View>
              <Text style={[styles.scrubMeta, { color: theme.textSecondary }]}>
                {chapterIndex + 1}/{chapters.length} ({chapterProgressPercent}%) ·{' '}
                {t.reader.remainingMins(remainingMinutes)}
              </Text>
            </View>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.nextChapter}
              disabled={chapterIndex >= maxChapterIdx}
              onPress={() => goToChapter(chapterIndex + 1)}
              style={[styles.scrubActionBtn, styles.scrubActionRight]}
            >
              <Text
                style={[
                  styles.scrubBtn,
                  {
                    color: theme.textSecondary,
                    opacity: chapterIndex >= maxChapterIdx ? 0.35 : 1,
                  },
                ]}
              >
                {t.reader.nextChapter}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.bottomActions}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.toc}
              style={styles.bottomActionBtn}
              onPress={() => {
                setDrawerInitialTab('toc');
                setDrawerVisible(true);
              }}
            >
              <Ionicons name="list-outline" size={21} color={theme.text} />
              <Text style={[styles.bottomActionLabel, { color: theme.textSecondary }]}>
                {t.reader.toc}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.notes}
              style={styles.bottomActionBtn}
              onPress={() => {
                setDrawerInitialTab('notes');
                setDrawerVisible(true);
              }}
            >
              <Ionicons name="create-outline" size={21} color={theme.text} />
              <Text style={[styles.bottomActionLabel, { color: theme.textSecondary }]}>
                {t.reader.notes}
                {bookAnnotations.length > 0 ? `(${bookAnnotations.length})` : ''}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.typography}
              style={styles.bottomActionBtn}
              onPress={() => setSettingsVisible(true)}
            >
              <Ionicons name="text-outline" size={21} color={theme.text} />
              <Text style={[styles.bottomActionLabel, { color: theme.textSecondary }]}>
                {t.reader.typography}
              </Text>
            </TouchableOpacity>

            {settings.readingMode === 'scroll' ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.reader.autoScroll}
                style={styles.bottomActionBtn}
                onPress={() => {
                  setAutoScrolling((v) => !v);
                  if (!autoScrolling) setShowChrome(false);
                }}
              >
                <Ionicons
                  name={autoScrolling ? 'pause-circle-outline' : 'play-circle-outline'}
                  size={21}
                  color={autoScrolling ? theme.accent : theme.text}
                />
                <Text
                  style={[
                    styles.bottomActionLabel,
                    { color: autoScrolling ? theme.accent : theme.textSecondary },
                  ]}
                >
                  {autoScrolling ? t.reader.autoScrollActive : t.reader.autoScroll}
                </Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.reader.scrollMode}
                style={styles.bottomActionBtn}
                onPress={() => onUpdateSettings({ readingMode: 'scroll' })}
              >
                <Ionicons name="albums-outline" size={21} color={theme.text} />
                <Text style={[styles.bottomActionLabel, { color: theme.textSecondary }]}>
                  {t.reader.pagedMode}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.reader.listen}
              style={styles.bottomActionBtn}
              onPress={handleToggleTtsFromHeader}
            >
              <Ionicons
                name={ttsPlaying ? 'pause-circle-outline' : 'headset-outline'}
                size={21}
                color={ttsActive ? theme.accent : theme.text}
              />
              <Text
                style={[
                  styles.bottomActionLabel,
                  { color: ttsActive ? theme.accent : theme.textSecondary },
                ]}
              >
                {t.reader.listen}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Non-blocking Eye-Care Brightness Dimmer Overlay */}
      {dimmerAlpha > 0.01 ? (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: `rgba(0, 0, 0, ${dimmerAlpha.toFixed(2)})` },
          ]}
        />
      ) : null}

      {/* Sheets */}
      <ReaderDrawerModal
        visible={drawerVisible}
        initialTab={drawerInitialTab}
        bookTitle={book.title}
        chapters={chapters}
        currentChapterIndex={chapterIndex}
        bookmarks={bookBookmarks}
        annotations={bookAnnotations}
        themeId={settings.theme}
        language={language}
        onSelectChapter={(idx) => goToChapter(idx, 0)}
        onSelectAnnotation={handleJumpToBlock}
        onDeleteBookmark={onDeleteBookmark}
        onDeleteAnnotation={onDeleteAnnotation}
        onExportNotes={() => {
          shareBookAnnotations(book, bookAnnotations, language);
        }}
        onClose={() => setDrawerVisible(false)}
      />

      <ReaderSettingsModal
        visible={settingsVisible}
        settings={settings}
        language={language}
        onUpdate={onUpdateSettings}
        onClose={() => setSettingsVisible(false)}
      />

      <SearchModal
        visible={searchVisible}
        chapters={chapters}
        themeId={settings.theme}
        language={language}
        onSelectResult={handleJumpToBlock}
        onClose={() => setSearchVisible(false)}
      />

      <AnnotationModal
        visible={selectedBlockForNote !== null}
        quote={selectedBlockForNote?.quote ?? ''}
        existingAnnotation={selectedBlockForNote?.existing}
        themeId={settings.theme}
        language={language}
        onSave={(color, note) => {
          if (!selectedBlockForNote || !currentChapter) return;
          onSaveAnnotation({
            existingId: selectedBlockForNote.existing?.id,
            chapterIndex,
            chapterTitle: currentChapter.title,
            blockIndex: selectedBlockForNote.blockIndex,
            quote: selectedBlockForNote.quote,
            note,
            color,
          });
        }}
        onDelete={() => {
          if (selectedBlockForNote?.existing) {
            onDeleteAnnotation(selectedBlockForNote.existing.id);
          }
        }}
        onSpeakFromHere={() => {
          if (selectedBlockForNote) {
            speakBlockAt(chapterIndex, selectedBlockForNote.blockIndex);
          }
        }}
        onShareQuote={(noteText) => {
          if (!selectedBlockForNote || !currentChapter) return;
          shareSingleQuote(book, currentChapter.title, selectedBlockForNote.quote, noteText);
        }}
        onClose={() => setSelectedBlockForNote(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  topIconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  topCenter: {
    flex: 1,
    paddingHorizontal: 4,
  },
  topBookTitle: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '600',
  },
  topChapterTitle: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 1,
  },
  topRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  minimalStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    gap: 12,
  },
  minimalText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.72,
  },
  minimalPercent: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.72,
    fontVariant: ['tabular-nums'],
  },
  pdfModeWrap: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pdfSegmentTrack: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    height: 38,
    gap: 2,
    maxWidth: 420,
    width: '100%',
    alignSelf: 'center',
  },
  pdfModeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 8,
  },
  pdfModeBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  pdfModeText: {
    fontSize: 13,
  },
  fullWidthStage: {
    flex: 1,
    width: '100%',
  },
  canvasWrap: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  scrollBody: {
    paddingTop: 18,
    flexGrow: 1,
  },
  tapFill: {
    flexGrow: 1,
  },
  blockWrapper: {
    borderRadius: 10,
  },
  imageBlockWrap: {
    alignItems: 'center',
    gap: 8,
  },
  comicImage: {
    width: '100%',
    borderRadius: 8,
  },
  imageCaption: {
    fontSize: 12,
    fontWeight: '500',
  },
  headingText: {
    fontWeight: '700',
    letterSpacing: -0.2,
    marginTop: 4,
  },
  quoteBlock: {
    borderLeftWidth: 3,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  codeBlock: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 14,
    gap: 6,
  },
  codeLang: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  codeText: {
    fontFamily: resolveFontFamily('mono'),
    lineHeight: 20,
  },
  listItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 18,
  },
  inlineNotePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  inlineNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  chapterFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 24,
    marginTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  chapterNavBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  chapterNavText: {
    fontSize: 15,
    fontWeight: '600',
  },
  pagedContainer: {
    flex: 1,
  },
  pagedContent: {
    paddingTop: 16,
    paddingBottom: 16,
    flexGrow: 1,
  },
  pagedFooterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
  },
  pagedFooterText: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.72,
    fontVariant: ['tabular-nums'],
  },
  ttsWrap: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  bottomBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingHorizontal: 12,
    gap: 4,
  },
  progressBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  scrubActionBtn: {
    minWidth: 52,
    height: 36,
    justifyContent: 'center',
  },
  scrubActionRight: {
    alignItems: 'flex-end',
  },
  scrubBtn: {
    fontSize: 13,
    fontWeight: '600',
  },
  scrubCenter: {
    flex: 1,
    gap: 4,
  },
  scrubTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  scrubFill: {
    height: '100%',
    borderRadius: 2,
  },
  scrubMeta: {
    fontSize: 11,
    textAlign: 'center',
  },
  bottomActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    maxWidth: 720,
    width: '100%',
    alignSelf: 'center',
  },
  bottomActionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minWidth: 56,
    minHeight: 46,
  },
  bottomActionLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
