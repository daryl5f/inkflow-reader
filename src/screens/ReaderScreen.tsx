import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  FlatList,
  GestureResponderEvent,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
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
  ReaderThemeId,
  ReadingProgress,
} from '../types/book';
import { estimateRemainingMinutes } from '../utils/badges';
import { shareBookAnnotations, shareSingleQuote } from '../utils/exportNotes';
import { buildGlobalBookPages, GlobalBookPage, PaginatedItem } from '../utils/pagination';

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

function formatClockTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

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
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const [containerSize, setContainerSize] = useState({ width: winWidth, height: winHeight });
  const width = containerSize.width > 0 ? containerSize.width : winWidth;
  const height = containerSize.height > 0 ? containerSize.height : winHeight;

  const theme = READER_THEMES[settings.theme] ?? READER_THEMES.paper;
  const t = TRANSLATIONS[language];
  const fontFamily = resolveFontFamily(settings.fontFamily);
  const bodyWeight = (settings.fontWeight ?? 'regular') === 'medium' ? '500' : '400';

  const chapters = content.chapters;
  const maxChapterIdx = Math.max(0, chapters.length - 1);
  const pageTurnStyle =
    settings.readingMode === 'scroll' ? 'scroll' : settings.pageTurnStyle ?? 'slide';

  // ZenReader default: enter directly into pure, distraction-free reading (HUD hidden)
  const [showChrome, setShowChrome] = useState(false);
  const [hudRendered, setHudRendered] = useState(false);
  const chromeAnim = useRef(new Animated.Value(0)).current;

  const [chapterIndex, setChapterIndex] = useState(
    Math.min(initialProgress?.chapterIndex ?? 0, maxChapterIdx)
  );
  const [pageInChapter, setPageInChapter] = useState(initialProgress?.pageIndex ?? 0);
  const [pdfViewMode, setPdfViewMode] = useState<'original' | 'reflow'>('reflow');
  const [autoScrolling, setAutoScrolling] = useState(false);
  const [clockText, setClockText] = useState(formatClockTime);
  const lastLightThemeRef = useRef<ReaderThemeId>(
    theme.isDark ? 'paper' : settings.theme
  );

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [drawerInitialTab, setDrawerInitialTab] = useState<'toc' | 'bookmarks' | 'notes'>('toc');
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [searchVisible, setSearchVisible] = useState(false);
  const [focusedBlockIndex, setFocusedBlockIndex] = useState<number | null>(null);

  const [selectedBlockForNote, setSelectedBlockForNote] = useState<{
    chapterIndex: number;
    blockIndex: number;
    quote: string;
    existing: Annotation | null;
  } | null>(null);

  // TTS & Sleep Timer state
  const [ttsActive, setTtsActive] = useState(false);
  const [ttsPlaying, setTtsPlaying] = useState(false);
  const [ttsBlockIndex, setTtsBlockIndex] = useState(0);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);

  const pagerRef = useRef<FlatList<GlobalBookPage> | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const scrollOffsetRef = useRef(0);
  const scrollContentHeightRef = useRef(0);
  const scrollViewportHeightRef = useRef(height);
  const progressBarWidthRef = useRef(240);
  const didInitialPagerScrollRef = useRef(false);

  const ttsPlayingRef = useRef(false);
  const chapterIndexRef = useRef(chapterIndex);
  const settingsRef = useRef(settings);
  const sessionStartRef = useRef(Date.now());
  const recordSessionRef = useRef(onRecordReadingSession);

  useEffect(() => {
    if (!theme.isDark) {
      lastLightThemeRef.current = settings.theme;
    }
  }, [settings.theme, theme.isDark]);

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

  // Subtle clock updater for bottom ZenReader footer
  useEffect(() => {
    const timer = setInterval(() => setClockText(formatClockTime()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Smooth ZenReader HUD slide + fade animation (NEVER moves reading content!)
  useEffect(() => {
    if (showChrome) {
      setHudRendered(true);
      Animated.timing(chromeAnim, {
        toValue: 1,
        duration: 210,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(chromeAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) setHudRendered(false);
      });
    }
  }, [showChrome, chromeAnim]);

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
    if (!autoScrolling || pageTurnStyle !== 'scroll') return undefined;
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
  }, [autoScrolling, pageTurnStyle]);

  const bookBookmarks = useMemo(
    () => bookmarks.filter((bm) => bm.bookId === book.id),
    [bookmarks, book.id]
  );

  const bookAnnotations = useMemo(
    () => annotations.filter((a) => a.bookId === book.id),
    [annotations, book.id]
  );

  const annotationsByKey = useMemo(() => {
    const map = new Map<string, Annotation>();
    for (const ann of bookAnnotations) {
      map.set(`${ann.chapterIndex}:${ann.blockIndex}`, ann);
    }
    return map;
  }, [bookAnnotations]);

  // Full-book continuous pages matched pixel-for-pixel to rendered pageBody area (93%-97% screen fill)
  const pageContentWidth = Math.min(width, 720);
  const pageTopInset = Math.max(insets.top, 8);
  const pageBottomInset = Math.max(insets.bottom, 6);
  // Exact vertical chrome inside each slide: quietHeader(22) + quietFooter(22) + bodyPadTop(6) + bodyPadBottom(2) = 52
  const exactPageBodyHeight = Math.max(220, height - pageTopInset - pageBottomInset - 52);

  const globalPages = useMemo(
    () =>
      buildGlobalBookPages(
        chapters,
        pageContentWidth,
        exactPageBodyHeight,
        settings.fontSize,
        settings.lineHeight,
        settings.paragraphSpacing,
        settings.horizontalPadding,
        Boolean(settings.firstLineIndent),
        true,
        annotationsByKey
      ),
    [
      chapters,
      pageContentWidth,
      exactPageBodyHeight,
      settings.fontSize,
      settings.lineHeight,
      settings.paragraphSpacing,
      settings.horizontalPadding,
      settings.firstLineIndent,
      annotationsByKey,
    ]
  );

  // Derive current global page index from (chapterIndex, pageInChapter)
  const currentGlobalIndex = useMemo(() => {
    let fallbackForChapter = 0;
    for (let i = 0; i < globalPages.length; i += 1) {
      const p = globalPages[i];
      if (p.chapterIndex === chapterIndex) {
        if (p.pageInChapter === pageInChapter) return i;
        fallbackForChapter = i;
      }
    }
    return Math.min(fallbackForChapter, Math.max(0, globalPages.length - 1));
  }, [globalPages, chapterIndex, pageInChapter]);

  const currentPageObj = globalPages[currentGlobalIndex] ?? globalPages[0];
  const currentChapter = chapters[chapterIndex] ?? chapters[0];

  // Jump pager to restored reading position on initial load, mode switch, or viewport resize
  useEffect(() => {
    if (pageTurnStyle === 'scroll') {
      didInitialPagerScrollRef.current = false;
      return;
    }
    if (!pagerRef.current || width <= 0) return;
    const targetOffset = currentGlobalIndex * width;
    if (!didInitialPagerScrollRef.current) {
      didInitialPagerScrollRef.current = true;
      setTimeout(() => {
        pagerRef.current?.scrollToOffset({ offset: targetOffset, animated: false });
      }, 0);
    }
  }, [pageTurnStyle, currentGlobalIndex, width]);

  const prevWidthRef = useRef(width);
  useEffect(() => {
    if (prevWidthRef.current !== width) {
      prevWidthRef.current = width;
      if (pageTurnStyle !== 'scroll' && pagerRef.current && width > 0) {
        pagerRef.current.scrollToOffset({ offset: currentGlobalIndex * width, animated: false });
      }
    }
  }, [width, pageTurnStyle, currentGlobalIndex]);

  const isCurrentChapterBookmarked = useMemo(
    () => bookBookmarks.some((bm) => bm.chapterIndex === chapterIndex),
    [bookBookmarks, chapterIndex]
  );

  const overallPercent = useMemo(() => {
    if (pageTurnStyle !== 'scroll' && globalPages.length > 0) {
      return Math.min(100, Math.max(1, Math.round(((currentGlobalIndex + 1) / globalPages.length) * 100)));
    }
    return Math.min(100, Math.max(1, Math.round(((chapterIndex + 0.5) / Math.max(1, chapters.length)) * 100)));
  }, [pageTurnStyle, globalPages.length, currentGlobalIndex, chapterIndex, chapters.length]);

  const remainingMinutes = useMemo(() => {
    const totalWords = chapters.reduce((sum, c) => sum + c.wordCount, 0);
    const remainingWords = Math.round(totalWords * Math.max(0, 1 - overallPercent / 100));
    return estimateRemainingMinutes(remainingWords);
  }, [chapters, overallPercent]);

  // Persist reading progress smoothly
  useEffect(() => {
    if (!currentChapter) return;
    onUpdateProgress({
      bookId: book.id,
      chapterIndex,
      pageIndex: pageInChapter,
      scrollOffset: 0,
      percent: overallPercent,
      updatedAt: Date.now(),
    });
  }, [book.id, chapterIndex, pageInChapter, overallPercent, currentChapter, onUpdateProgress]);

  const jumpToGlobalPage = useCallback(
    (targetGlobalIdx: number, animated: boolean) => {
      const clamped = Math.max(0, Math.min(globalPages.length - 1, targetGlobalIdx));
      const target = globalPages[clamped];
      if (!target) return;
      setChapterIndex(target.chapterIndex);
      setPageInChapter(target.pageInChapter);
      if (pageTurnStyle !== 'scroll') {
        pagerRef.current?.scrollToOffset({
          offset: clamped * width,
          animated: animated && pageTurnStyle === 'slide',
        });
      }
    },
    [globalPages, pageTurnStyle, width]
  );

  const goToChapter = useCallback(
    (nextIndex: number, targetBlock: number | null = null) => {
      const clamped = Math.max(0, Math.min(maxChapterIdx, nextIndex));
      setFocusedBlockIndex(targetBlock);
      setAutoScrolling(false);

      if (pageTurnStyle === 'scroll') {
        setChapterIndex(clamped);
        setPageInChapter(0);
        scrollOffsetRef.current = 0;
        scrollRef.current?.scrollTo({ y: 0, animated: false });
        return;
      }

      const foundIdx = globalPages.findIndex(
        (p) =>
          p.chapterIndex === clamped &&
          (targetBlock === null
            ? p.pageInChapter === 0
            : p.items.some((it) => it.blockIndex === targetBlock))
      );
      const fallbackIdx = globalPages.findIndex((p) => p.chapterIndex === clamped);
      const dest = foundIdx >= 0 ? foundIdx : Math.max(0, fallbackIdx);
      jumpToGlobalPage(dest, false);
    },
    [maxChapterIdx, pageTurnStyle, globalPages, jumpToGlobalPage]
  );

  const handleTurnPrev = useCallback(() => {
    if (pageTurnStyle === 'scroll') {
      const step = Math.max(240, scrollViewportHeightRef.current * 0.8);
      if (scrollOffsetRef.current <= 12 && chapterIndex > 0) {
        goToChapter(chapterIndex - 1);
      } else {
        const nextY = Math.max(0, scrollOffsetRef.current - step);
        scrollOffsetRef.current = nextY;
        scrollRef.current?.scrollTo({ y: nextY, animated: true });
      }
      return;
    }
    if (currentGlobalIndex > 0) {
      jumpToGlobalPage(currentGlobalIndex - 1, true);
    }
  }, [pageTurnStyle, chapterIndex, goToChapter, currentGlobalIndex, jumpToGlobalPage]);

  const handleTurnNext = useCallback(() => {
    if (pageTurnStyle === 'scroll') {
      const step = Math.max(240, scrollViewportHeightRef.current * 0.8);
      const maxY = Math.max(0, scrollContentHeightRef.current - scrollViewportHeightRef.current);
      if (scrollOffsetRef.current >= maxY - 12 && chapterIndex < maxChapterIdx) {
        goToChapter(chapterIndex + 1);
      } else {
        const nextY = Math.min(maxY, scrollOffsetRef.current + step);
        scrollOffsetRef.current = nextY;
        scrollRef.current?.scrollTo({ y: nextY, animated: true });
      }
      return;
    }
    if (currentGlobalIndex + 1 < globalPages.length) {
      jumpToGlobalPage(currentGlobalIndex + 1, true);
    }
  }, [
    pageTurnStyle,
    chapterIndex,
    maxChapterIdx,
    goToChapter,
    currentGlobalIndex,
    globalPages.length,
    jumpToGlobalPage,
  ]);

  // Keyboard arrow support on Web / iPad physical keyboard
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (drawerVisible || settingsVisible || searchVisible || selectedBlockForNote) return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        if (showChrome) setShowChrome(false);
        handleTurnNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (showChrome) setShowChrome(false);
        handleTurnPrev();
      } else if (e.key === 'Escape' && showChrome) {
        setShowChrome(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    drawerVisible,
    settingsVisible,
    searchVisible,
    selectedBlockForNote,
    showChrome,
    handleTurnNext,
    handleTurnPrev,
  ]);

  /**
   * ZenReader Interaction Model:
   * - If HUD is open -> ANY tap on reading area smoothly dismisses HUD (never accidentally turns page!)
   * - If Auto-Scroll is active -> tap pauses Auto-Scroll
   * - Otherwise:
   *   - Left 30% -> Smooth animated previous page
   *   - Center 40% -> Smoothly toggle floating Top & Bottom HUD overlays (0px text shift!)
   *   - Right 30% -> Smooth animated next page
   */
  const handleReadingSurfaceTap = useCallback(
    (event: GestureResponderEvent) => {
      if (showChrome) {
        setShowChrome(false);
        return;
      }
      if (autoScrolling) {
        setAutoScrolling(false);
        return;
      }

      const nativeEvt = event.nativeEvent as GestureResponderEvent['nativeEvent'] & {
        clientX?: number;
      };
      const tapX = nativeEvt.pageX ?? nativeEvt.clientX ?? width / 2;
      const ratio = width > 0 ? tapX / width : 0.5;
      const tapPaging = settings.tapToTurnPage ?? true;

      if (tapPaging && ratio < 0.30) {
        handleTurnPrev();
      } else if (tapPaging && ratio > 0.70) {
        handleTurnNext();
      } else {
        setShowChrome(true);
      }
    },
    [showChrome, autoScrolling, width, settings.tapToTurnPage, handleTurnPrev, handleTurnNext]
  );

  // Sync page state when user swipes horizontally in FlatList pager
  const handlePagerMomentumEnd = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width <= 0) return;
      const idx = Math.round(e.nativeEvent.contentOffset.x / width);
      const clamped = Math.max(0, Math.min(globalPages.length - 1, idx));
      const target = globalPages[clamped];
      if (target) {
        setChapterIndex(target.chapterIndex);
        setPageInChapter(target.pageInChapter);
      }
    },
    [width, globalPages]
  );

  const handleVerticalScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
    scrollContentHeightRef.current = e.nativeEvent.contentSize.height;
    scrollViewportHeightRef.current = e.nativeEvent.layoutMeasurement.height;
  }, []);

  const handleProgressBarTap = (e: GestureResponderEvent) => {
    const barW = Math.max(1, progressBarWidthRef.current);
    const ratio = Math.max(0, Math.min(1, e.nativeEvent.locationX / barW));
    if (pageTurnStyle === 'scroll') {
      const targetCh = Math.round(ratio * maxChapterIdx);
      goToChapter(targetCh);
    } else {
      const targetPage = Math.round(ratio * Math.max(0, globalPages.length - 1));
      jumpToGlobalPage(targetPage, false);
    }
  };

  const handleQuickToggleNight = () => {
    if (theme.isDark) {
      onUpdateSettings({ theme: lastLightThemeRef.current || 'paper' });
    } else {
      lastLightThemeRef.current = settings.theme;
      onUpdateSettings({ theme: 'night' });
    }
  };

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
          goToChapter(nextCh);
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
    [chapters, goToChapter]
  );

  const handleToggleTts = () => {
    if (ttsActive && ttsPlaying) {
      stopSpeaking();
      setTtsPlaying(false);
      ttsPlayingRef.current = false;
      return;
    }
    if (book.format === 'pdf' && pdfViewMode === 'original') {
      setPdfViewMode('reflow');
    }
    setShowChrome(false);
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

  const openNoteEditor = (chIdx: number, blockIndex: number, block: ContentBlock) => {
    if (block.type === 'divider' || block.type === 'image') return;
    setSelectedBlockForNote({
      chapterIndex: chIdx,
      blockIndex,
      quote: block.text,
      existing: annotationsByKey.get(`${chIdx}:${blockIndex}`) ?? null,
    });
  };

  const renderContentItem = (
    item: PaginatedItem,
    chIdx: number,
    keyPrefix: string,
    isLastOnPage = false
  ) => {
    const { block, blockIndex, textOverride, isContinuation } = item;

    if (block.type === 'divider') {
      return (
        <View
          key={`${keyPrefix}-${blockIndex}`}
          style={[styles.divider, { backgroundColor: theme.border }]}
        />
      );
    }

    if (block.type === 'image') {
      return (
        <View
          key={`${keyPrefix}-${blockIndex}`}
          style={[
            styles.imageBlockWrap,
            { marginBottom: isLastOnPage ? 0 : settings.paragraphSpacing },
          ]}
        >
          <Image
            source={{ uri: block.uri }}
            style={[styles.comicImage, { height: Math.max(360, height * 0.72) }]}
            resizeMode="contain"
          />
          {block.caption ? (
            <Text style={[styles.imageCaption, { color: theme.textSecondary }]}>
              {block.caption}
            </Text>
          ) : null}
        </View>
      );
    }

    const annotation = annotationsByKey.get(`${chIdx}:${blockIndex}`);
    const isTtsSpeaking = ttsActive && chIdx === chapterIndex && ttsBlockIndex === blockIndex;
    const isSearchFocused = chIdx === chapterIndex && focusedBlockIndex === blockIndex;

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
    const indentPrefix = settings.firstLineIndent && !isContinuation ? '\u3000\u3000' : '';
    const alignStyle = settings.textAlign === 'justify' ? 'justify' : 'left';
    const displayText = textOverride ?? block.text;

    const renderInner = () => {
      if (block.type === 'heading') {
        const scale = block.level === 1 ? 1.38 : block.level === 2 ? 1.22 : 1.08;
        const headingSize = Math.round(settings.fontSize * scale);
        const isChapterOpening = blockIndex === 0 && block.level <= 2;
        return (
          <View style={{ marginTop: blockIndex === 0 ? 10 : 8 }}>
            <Text
              accessibilityRole="header"
              style={[
                styles.headingText,
                {
                  color: theme.text,
                  fontSize: headingSize,
                  lineHeight: Math.round(headingSize * 1.35),
                  fontFamily,
                },
              ]}
            >
              {displayText}
            </Text>
            {isChapterOpening ? (
              <View
                style={[
                  styles.chapterHeadingRule,
                  { backgroundColor: theme.accent, opacity: 0.45 },
                ]}
              />
            ) : null}
          </View>
        );
      }

      if (block.type === 'quote') {
        return (
          <View
            style={[
              styles.quoteBlock,
              { borderLeftColor: theme.accent, backgroundColor: theme.surface },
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
              {displayText}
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
                { color: theme.text, fontSize: Math.max(12, settings.fontSize - 4) },
              ]}
            >
              {displayText}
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
              {displayText}
            </Text>
          </View>
        );
      }

      if (!textOverride && block.runs && block.runs.length > 0) {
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
          {displayText}
        </Text>
      );
    };

    return (
      <Pressable
        key={`${keyPrefix}-${blockIndex}-${isContinuation ? 'c' : 's'}`}
        onPress={handleReadingSurfaceTap}
        onLongPress={() => openNoteEditor(chIdx, blockIndex, block)}
        delayLongPress={320}
        style={[
          styles.blockWrapper,
          {
            marginBottom: isLastOnPage ? 0 : settings.paragraphSpacing,
            backgroundColor: highlightBg,
            borderLeftColor: leftBorderColor,
            borderLeftWidth: annotation || isTtsSpeaking ? 3 : 0,
            paddingHorizontal: annotation || isTtsSpeaking || isSearchFocused ? 11 : 0,
            paddingVertical: annotation || isTtsSpeaking || isSearchFocused ? 6 : 0,
          },
        ]}
      >
        {renderInner()}
        {annotation?.note && !isContinuation ? (
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => openNoteEditor(chIdx, blockIndex, block)}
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

  const renderSinglePage = useCallback(
    ({ item: page }: { item: GlobalBookPage }) => {
      const pagePct = Math.min(
        100,
        Math.max(1, Math.round(((page.globalIndex + 1) / Math.max(1, globalPages.length)) * 100))
      );
      const isChapterLastPage =
        page.pageInChapter === page.totalPagesInChapter - 1 &&
        page.chapterIndex < chapters.length - 1;

      return (
        <Pressable
          onPress={handleReadingSurfaceTap}
          style={[
            styles.pageSlide,
            {
              width,
              height,
              paddingTop: pageTopInset,
              paddingBottom: pageBottomInset,
            },
          ]}
        >
          {/* Quiet Top Header (fixed 22px height — never shifts when HUD opens!) */}
          <View
            style={[
              styles.quietHeader,
              { paddingHorizontal: settings.horizontalPadding, maxWidth: 720 },
            ]}
          >
            <Text style={[styles.quietText, { color: theme.textSecondary }]} numberOfLines={1}>
              {page.chapterTitle}
            </Text>
            <Text style={[styles.quietBookName, { color: theme.textSecondary }]} numberOfLines={1}>
              {book.title}
            </Text>
          </View>

          {/* Crisp Full-Fill Page Text Area (93%-97% vertical fill) */}
          <View
            style={[
              styles.pageBody,
              { paddingHorizontal: settings.horizontalPadding, maxWidth: 720 },
            ]}
          >
            {page.items.map((it, idx) =>
              renderContentItem(
                it,
                page.chapterIndex,
                `p${page.globalIndex}`,
                idx === page.items.length - 1
              )
            )}
            {isChapterLastPage && page.remainingHeight >= 64 ? (
              <View style={styles.chapterEndOrnament}>
                <View style={[styles.ornamentLine, { backgroundColor: theme.border }]} />
                <Text style={[styles.ornamentText, { color: theme.textSecondary }]}>
                  {language === 'en' ? 'End of Chapter' : '本章完 · 滑动继续'}
                </Text>
                <View style={[styles.ornamentLine, { backgroundColor: theme.border }]} />
              </View>
            ) : null}
          </View>

          {/* Quiet Bottom Status Footer + Subtle 2px Progress Hairline */}
          <View
            style={[
              styles.quietFooterWrap,
              { paddingHorizontal: settings.horizontalPadding, maxWidth: 720 },
            ]}
          >
            <View style={styles.quietFooter}>
              <Text style={[styles.quietText, { color: theme.textSecondary }]}>{clockText}</Text>
              <Text style={[styles.quietPageCount, { color: theme.textSecondary }]}>
                {page.globalIndex + 1} / {globalPages.length} · {pagePct}%
              </Text>
            </View>
            <View style={[styles.microProgressTrack, { backgroundColor: theme.border }]}>
              <View
                style={[
                  styles.microProgressFill,
                  { backgroundColor: theme.accent, width: `${pagePct}%` },
                ]}
              />
            </View>
          </View>
        </Pressable>
      );
    },
    [
      globalPages.length,
      chapters.length,
      handleReadingSurfaceTap,
      width,
      height,
      pageTopInset,
      pageBottomInset,
      settings.horizontalPadding,
      theme.textSecondary,
      theme.border,
      theme.accent,
      book.title,
      clockText,
      language,
      renderContentItem,
    ]
  );

  const dimmerAlpha = Math.max(0, Math.min(0.6, 1 - (settings.brightness ?? 1)));

  const topBarTranslateY = chromeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 0],
  });
  const bottomBarTranslateY = chromeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  return (
    <View
      style={[styles.root, { backgroundColor: theme.background }]}
      onLayout={(e) => {
        const { width: lw, height: lh } = e.nativeEvent.layout;
        if (
          lw > 0 &&
          lh > 0 &&
          (Math.abs(lw - containerSize.width) > 1 || Math.abs(lh - containerSize.height) > 1)
        ) {
          setContainerSize({ width: lw, height: lh });
        }
      }}
    >
      {/* Fixed Full-Screen Reading Surface (NEVER jumps when HUD toggles!) */}
      {book.format === 'pdf' && pdfViewMode === 'original' && content.pdfBase64 ? (
        <View style={[styles.pdfFullWrap, { paddingTop: Math.max(insets.top, 8) }]}>
          <PdfOriginalViewer
            pdfBase64={content.pdfBase64}
            pageNumber={chapterIndex + 1}
            totalPages={chapters.length}
            themeId={settings.theme}
            language={language}
            onSwitchToReflow={() => setPdfViewMode('reflow')}
          />
        </View>
      ) : pageTurnStyle === 'scroll' ? (
        <View
          style={[
            styles.scrollShell,
            {
              paddingTop: Math.max(insets.top, 10),
              paddingBottom: Math.max(insets.bottom, 10),
            },
          ]}
        >
          <View
            style={[
              styles.quietHeader,
              { paddingHorizontal: settings.horizontalPadding, maxWidth: 720 },
            ]}
          >
            <Text style={[styles.quietText, { color: theme.textSecondary }]} numberOfLines={1}>
              {currentChapter?.title}
            </Text>
            <Text style={[styles.quietPageCount, { color: theme.textSecondary }]}>
              {overallPercent}%
            </Text>
          </View>

          <ScrollView
            ref={scrollRef}
            onScroll={handleVerticalScroll}
            scrollEventThrottle={32}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollBody,
              { paddingHorizontal: settings.horizontalPadding },
            ]}
          >
            <Pressable onPress={handleReadingSurfaceTap} style={styles.scrollTapArea}>
              {currentChapter?.blocks.map((block, idx) =>
                renderContentItem({ block, blockIndex: idx }, chapterIndex, `sc${chapterIndex}`)
              )}
            </Pressable>

            <View style={[styles.chapterFooter, { borderTopColor: theme.border }]}>
              <TouchableOpacity
                accessibilityRole="button"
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
        </View>
      ) : (
        /* Native 60fps Horizontal Sliding Book Pager (ZenReader / Apple Books style) */
        <FlatList
          ref={pagerRef}
          data={globalPages}
          keyExtractor={(item) => `gpage-${item.globalIndex}`}
          renderItem={renderSinglePage}
          horizontal
          pagingEnabled
          scrollEnabled={pageTurnStyle === 'slide'}
          decelerationRate="fast"
          bounces={false}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handlePagerMomentumEnd}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          windowSize={3}
          initialNumToRender={1}
          maxToRenderPerBatch={2}
          removeClippedSubviews={Platform.OS !== 'web'}
          style={styles.pagerList}
        />
      )}

      {/* Floating TTS Mini-Player (positioned cleanly above bottom edge) */}
      {ttsActive ? (
        <View
          style={[
            styles.floatingTtsContainer,
            { bottom: showChrome ? Math.max(insets.bottom, 12) + 126 : Math.max(insets.bottom, 16) },
          ]}
        >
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

      {/* ZenReader Floating Overlay HUD (position: absolute — ZERO layout shift!) */}
      {hudRendered ? (
        <>
          {/* Transparent tap-to-dismiss veil over reading canvas */}
          <Pressable
            accessibilityLabel={t.reader.showToolbar}
            onPress={() => setShowChrome(false)}
            style={styles.hudDismissBackdrop}
          />

          {/* Floating Top Bar */}
          <Animated.View
            style={[
              styles.floatingTopBar,
              {
                paddingTop: Math.max(insets.top, 8),
                backgroundColor: theme.elevatedSurface,
                borderBottomColor: theme.border,
                opacity: chromeAnim,
                transform: [{ translateY: topBarTranslateY }],
              },
            ]}
          >
            <View style={styles.hudInnerRow}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.tabs.bookshelf}
                onPress={onBack}
                style={styles.topIconBtn}
              >
                <Ionicons name="chevron-back" size={24} color={theme.text} />
              </TouchableOpacity>

              <View style={styles.topCenter}>
                <Text style={[styles.topBookTitle, { color: theme.text }]} numberOfLines={1}>
                  {book.title}
                </Text>
                <Text
                  style={[styles.topChapterTitle, { color: theme.textSecondary }]}
                  numberOfLines={1}
                >
                  {currentPageObj?.chapterTitle ?? currentChapter?.title ?? ''}
                </Text>
              </View>

              <View style={styles.topRightActions}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.reader.searchPlaceholder}
                  onPress={() => {
                    setShowChrome(false);
                    setSearchVisible(true);
                  }}
                  style={styles.topIconBtn}
                >
                  <Ionicons name="search-outline" size={21} color={theme.text} />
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

            {/* PDF Original / Reflow Segmented Toggle inside Floating Top Bar */}
            {book.format === 'pdf' && content.pdfBase64 ? (
              <View style={styles.pdfModeInHud}>
                <View style={[styles.pdfSegmentTrack, { backgroundColor: theme.segmentTrack }]}>
                  {[
                    {
                      id: 'original' as const,
                      icon: 'document-outline' as const,
                      label: t.reader.originalPdf,
                    },
                    {
                      id: 'reflow' as const,
                      icon: 'reader-outline' as const,
                      label: t.reader.reflowText,
                    },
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
          </Animated.View>

          {/* Floating Bottom Bar */}
          <Animated.View
            style={[
              styles.floatingBottomBar,
              {
                paddingBottom: Math.max(insets.bottom, 10),
                backgroundColor: theme.elevatedSurface,
                borderTopColor: theme.border,
                opacity: chromeAnim,
                transform: [{ translateY: bottomBarTranslateY }],
              },
            ]}
          >
            {/* Interactive Tap-to-Seek Progress Scrubber */}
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
                    { color: theme.textSecondary, opacity: chapterIndex <= 0 ? 0.35 : 1 },
                  ]}
                >
                  {t.reader.prevChapter}
                </Text>
              </TouchableOpacity>

              <View style={styles.scrubCenter}>
                <Pressable
                  onPress={handleProgressBarTap}
                  onLayout={(e) => {
                    progressBarWidthRef.current = e.nativeEvent.layout.width;
                  }}
                  style={styles.scrubHitArea}
                >
                  <View style={[styles.scrubTrack, { backgroundColor: theme.segmentTrack }]}>
                    <View
                      style={[
                        styles.scrubFill,
                        { backgroundColor: theme.accentFill, width: `${overallPercent}%` },
                      ]}
                    />
                  </View>
                </Pressable>
                <Text style={[styles.scrubMeta, { color: theme.textSecondary }]}>
                  {pageTurnStyle !== 'scroll'
                    ? `${currentGlobalIndex + 1}/${globalPages.length} (${overallPercent}%) · ${t.reader.remainingMins(remainingMinutes)}`
                    : `${chapterIndex + 1}/${chapters.length} (${overallPercent}%) · ${t.reader.remainingMins(remainingMinutes)}`}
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
                    { color: theme.textSecondary, opacity: chapterIndex >= maxChapterIdx ? 0.35 : 1 },
                  ]}
                >
                  {t.reader.nextChapter}
                </Text>
              </TouchableOpacity>
            </View>

            {/* ZenReader 5 Quick Actions */}
            <View style={styles.bottomActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.reader.toc}
                style={styles.bottomActionBtn}
                onPress={() => {
                  setShowChrome(false);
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
                accessibilityLabel={theme.isDark ? 'Day' : 'Night'}
                style={styles.bottomActionBtn}
                onPress={handleQuickToggleNight}
              >
                <Ionicons
                  name={theme.isDark ? 'sunny-outline' : 'moon-outline'}
                  size={21}
                  color={theme.text}
                />
                <Text style={[styles.bottomActionLabel, { color: theme.textSecondary }]}>
                  {theme.isDark
                    ? language === 'en'
                      ? 'Day'
                      : '日间'
                    : language === 'en'
                    ? 'Night'
                    : '夜间'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.reader.typography}
                style={styles.bottomActionBtn}
                onPress={() => {
                  setShowChrome(false);
                  setSettingsVisible(true);
                }}
              >
                <Ionicons name="text-outline" size={21} color={theme.text} />
                <Text style={[styles.bottomActionLabel, { color: theme.textSecondary }]}>
                  {t.reader.typography}
                </Text>
              </TouchableOpacity>

              {pageTurnStyle === 'scroll' ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.reader.autoScroll}
                  style={styles.bottomActionBtn}
                  onPress={() => {
                    setAutoScrolling((v) => !v);
                    setShowChrome(false);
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
                  accessibilityLabel={t.reader.listen}
                  style={styles.bottomActionBtn}
                  onPress={handleToggleTts}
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
              )}

              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.reader.notes}
                style={styles.bottomActionBtn}
                onPress={() => {
                  setShowChrome(false);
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
            </View>
          </Animated.View>
        </>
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
        onSelectChapter={(idx) => goToChapter(idx)}
        onSelectAnnotation={(chIdx, blkIdx) => goToChapter(chIdx, blkIdx)}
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
        onSelectResult={(chIdx, blkIdx) => goToChapter(chIdx, blkIdx)}
        onClose={() => setSearchVisible(false)}
      />

      <AnnotationModal
        visible={selectedBlockForNote !== null}
        quote={selectedBlockForNote?.quote ?? ''}
        existingAnnotation={selectedBlockForNote?.existing}
        themeId={settings.theme}
        language={language}
        onSave={(color, note) => {
          if (!selectedBlockForNote) return;
          const targetCh = chapters[selectedBlockForNote.chapterIndex] ?? currentChapter;
          if (!targetCh) return;
          onSaveAnnotation({
            existingId: selectedBlockForNote.existing?.id,
            chapterIndex: selectedBlockForNote.chapterIndex,
            chapterTitle: targetCh.title,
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
            speakBlockAt(selectedBlockForNote.chapterIndex, selectedBlockForNote.blockIndex);
          }
        }}
        onShareQuote={(noteText) => {
          if (!selectedBlockForNote) return;
          const targetCh = chapters[selectedBlockForNote.chapterIndex] ?? currentChapter;
          if (!targetCh) return;
          shareSingleQuote(book, targetCh.title, selectedBlockForNote.quote, noteText);
        }}
        onClose={() => setSelectedBlockForNote(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    position: 'relative',
  },
  pagerList: {
    flex: 1,
  },
  pageSlide: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  quietHeader: {
    width: '100%',
    height: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  quietFooterWrap: {
    width: '100%',
    height: 22,
    justifyContent: 'space-between',
  },
  quietFooter: {
    width: '100%',
    height: 19,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  microProgressTrack: {
    width: '100%',
    height: 2,
    borderRadius: 1,
    overflow: 'hidden',
    opacity: 0.42,
  },
  microProgressFill: {
    height: '100%',
    borderRadius: 1,
  },
  quietText: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.56,
    flexShrink: 1,
  },
  quietBookName: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.46,
    maxWidth: '40%',
  },
  quietPageCount: {
    fontSize: 11,
    fontWeight: '500',
    opacity: 0.56,
    fontVariant: ['tabular-nums'],
  },
  pageBody: {
    flex: 1,
    width: '100%',
    paddingTop: 6,
    paddingBottom: 2,
    overflow: 'hidden',
  },
  chapterHeadingRule: {
    width: 34,
    height: 2.5,
    borderRadius: 1.5,
    marginTop: 8,
    marginBottom: 4,
  },
  chapterEndOrnament: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 22,
    opacity: 0.6,
  },
  ornamentLine: {
    height: StyleSheet.hairlineWidth,
    width: 36,
  },
  ornamentText: {
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.8,
  },
  scrollShell: {
    flex: 1,
    alignItems: 'center',
  },
  scrollBody: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    paddingTop: 12,
    paddingBottom: 60,
    flexGrow: 1,
  },
  scrollTapArea: {
    flexGrow: 1,
  },
  pdfFullWrap: {
    flex: 1,
  },
  hudDismissBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 10,
  },
  floatingTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: 8,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 8,
  },
  hudInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: 740,
    width: '100%',
    alignSelf: 'center',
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
  pdfModeInHud: {
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 2,
  },
  pdfSegmentTrack: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    height: 36,
    gap: 2,
    maxWidth: 380,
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
  floatingBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingHorizontal: 14,
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.10,
    shadowRadius: 12,
    elevation: 10,
  },
  floatingTtsContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 25,
    maxWidth: 720,
    alignSelf: 'center',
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
    marginVertical: 16,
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
    gap: 2,
  },
  scrubHitArea: {
    paddingVertical: 10,
    justifyContent: 'center',
  },
  scrubTrack: {
    height: 5,
    borderRadius: 2.5,
    overflow: 'hidden',
  },
  scrubFill: {
    height: '100%',
    borderRadius: 2.5,
  },
  scrubMeta: {
    fontSize: 11,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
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
