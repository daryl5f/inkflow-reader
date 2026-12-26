import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookCover } from '../components/BookCover';
import { AppChromePalette, FORMAT_META, resolveFontFamily } from '../constants/themes';
import { getTimeGreeting, TRANSLATIONS } from '../i18n/translations';
import {
  Annotation,
  AppLanguage,
  Book,
  BookFormat,
  Bookmark,
  BookshelfSortBy,
  ReadingProgress,
  ReadingStats,
} from '../types/book';
import { formatFileSize, formatRelativeTime, formatWordCount } from '../utils/formatters';
import { computeCheckInStreak, toDateKey } from '../utils/stats';

type ShelfFilterId = 'all' | 'favorites' | 'finished' | BookFormat;

const SORT_ORDER: BookshelfSortBy[] = ['recent', 'title', 'progress', 'added'];

interface BookshelfScreenProps {
  books: Book[];
  progressMap: Record<string, ReadingProgress>;
  bookmarks: Bookmark[];
  annotations: Annotation[];
  stats: ReadingStats;
  dailyGoalMinutes: number;
  chrome: AppChromePalette;
  language: AppLanguage;
  importing: boolean;
  statusMessage: string | null;
  onDismissStatus: () => void;
  onImportBook: () => void;
  onOpenBook: (book: Book) => void;
  onDeleteBook: (bookId: string) => void;
  onUpdateBookMeta: (bookId: string, patch: Partial<Pick<Book, 'isFavorite' | 'isFinished'>>) => void;
  onJumpToStats: () => void;
}

export const BookshelfScreen: React.FC<BookshelfScreenProps> = ({
  books,
  progressMap,
  bookmarks,
  annotations,
  stats,
  dailyGoalMinutes,
  chrome,
  language,
  importing,
  statusMessage,
  onDismissStatus,
  onImportBook,
  onOpenBook,
  onDeleteBook,
  onUpdateBookMeta,
  onJumpToStats,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const t = TRANSLATIONS[language];
  const serifFont = resolveFontFamily('serif');

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [formatFilter, setFormatFilter] = useState<ShelfFilterId>('all');
  const [sortBy, setSortBy] = useState<BookshelfSortBy>('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const filterOptions = useMemo(() => {
    const base: { id: ShelfFilterId; label: string }[] = [
      { id: 'all', label: t.bookshelf.allFormats },
      { id: 'favorites', label: `★ ${t.bookshelf.favoritesFilter}` },
      { id: 'finished', label: `✓ ${t.bookshelf.finishedFilter}` },
      { id: 'txt', label: 'TXT' },
      { id: 'epub', label: 'EPUB' },
      { id: 'pdf', label: 'PDF' },
      { id: 'md', label: 'Markdown' },
    ];
    const extraFormats: BookFormat[] = ['docx', 'mobi', 'fb2', 'html', 'rtf', 'cbz'];
    for (const fmt of extraFormats) {
      if (books.some((b) => b.format === fmt)) {
        base.push({ id: fmt, label: FORMAT_META[fmt].label });
      }
    }
    return base;
  }, [books, t]);

  const todayMinutes = Math.round((stats.dailySeconds[toDateKey()] ?? 0) / 60);
  const streakDays = computeCheckInStreak(stats.checkInDates);
  const goalPct = Math.min(100, Math.round((todayMinutes / Math.max(1, dailyGoalMinutes)) * 100));

  const sortedBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...books]
      .filter((b) => {
        if (formatFilter === 'all') return true;
        if (formatFilter === 'favorites') return Boolean(b.isFavorite);
        if (formatFilter === 'finished') return Boolean(b.isFinished);
        return b.format === formatFilter;
      })
      .filter((b) => {
        if (!query) return true;
        return (
          b.title.toLowerCase().includes(query) ||
          b.author.toLowerCase().includes(query) ||
          b.fileName.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'added') return b.addedAt - a.addedAt;
        if (sortBy === 'progress') {
          return (progressMap[b.id]?.percent ?? 0) - (progressMap[a.id]?.percent ?? 0);
        }
        // Recent: favorites float slightly or pure lastReadAt
        return b.lastReadAt - a.lastReadAt;
      });
  }, [books, formatFilter, searchQuery, sortBy, progressMap]);

  const cycleSort = () => {
    const idx = SORT_ORDER.indexOf(sortBy);
    setSortBy(SORT_ORDER[(idx + 1) % SORT_ORDER.length]);
  };

  const activeFilterLabel =
    filterOptions.find((f) => f.id === formatFilter)?.label ?? formatFilter.toUpperCase();

  const recentBook = useMemo(() => {
    if (books.length === 0) return null;
    return [...books].sort((a, b) => b.lastReadAt - a.lastReadAt)[0];
  }, [books]);

  // Generous 2-column boutique grid on phones; adapts gracefully on tablets/desktop
  const gridColumns = width >= 700 ? 4 : width >= 520 ? 3 : 2;
  const horizontalGap = 16;
  const contentWidth = Math.min(width, 760) - 40;
  const cardWidth = Math.floor((contentWidth - horizontalGap * (gridColumns - 1)) / gridColumns);
  const coverWidth = cardWidth - 20;
  const coverHeight = Math.round(coverWidth * 1.38);

  const getBookStats = (bookId: string) => ({
    progress: progressMap[bookId],
    bookmarkCount: bookmarks.filter((bm) => bm.bookId === bookId).length,
    annotationCount: annotations.filter((a) => a.bookId === bookId).length,
  });

  return (
    <View style={[styles.root, { backgroundColor: chrome.groupedBg, paddingTop: insets.top }]}>
      <View style={styles.maxWidthWrap}>
        {/* Editorial Greeting & Large Title Bar */}
        <View style={styles.header}>
          <View style={styles.titleColumn}>
            <Text style={[styles.greetingText, { color: chrome.accentText }]}>
              {getTimeGreeting(language)}
            </Text>
            <Text accessibilityRole="header" style={[styles.largeTitle, { color: chrome.label }]}>
              {t.bookshelf.title}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                viewMode === 'grid' ? t.bookshelf.viewListA11y : t.bookshelf.viewGridA11y
              }
              onPress={() => setViewMode((m) => (m === 'grid' ? 'list' : 'grid'))}
              style={[styles.toolbarIconBtn, { backgroundColor: chrome.cardBg }]}
            >
              <Ionicons
                name={viewMode === 'grid' ? 'list-outline' : 'grid-outline'}
                size={21}
                color={chrome.label}
              />
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.bookshelf.importLocalBtn}
              onPress={onImportBook}
              disabled={importing}
              style={[styles.importBtn, { backgroundColor: chrome.accentFill }]}
            >
              {importing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                  <Text style={styles.importBtnText}>{t.bookshelf.importBtn}</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Explicit-dismiss Status Feedback Banner */}
        {statusMessage ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.statusBanner,
              { backgroundColor: chrome.accentSoft, borderColor: chrome.separator },
            ]}
          >
            <Ionicons name="checkmark-circle" size={18} color={chrome.accentOnSoft} />
            <Text style={[styles.statusBannerText, { color: chrome.label }]}>{statusMessage}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.bookshelf.close}
              onPress={onDismissStatus}
              style={styles.dismissStatusBtn}
            >
              <Ionicons name="close" size={18} color={chrome.secondaryLabel} />
            </TouchableOpacity>
          </View>
        ) : null}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: 116 }]}
        >
          {/* Daily Reading Pulse Pill (links to Stats) */}
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t.bookshelf.todayPulse(todayMinutes, dailyGoalMinutes)}
            activeOpacity={0.85}
            onPress={onJumpToStats}
            style={[styles.pulseCard, { backgroundColor: chrome.cardBg }]}
          >
            <View style={styles.pulseLeft}>
              <View style={[styles.pulseIconCircle, { backgroundColor: chrome.accentSoft }]}>
                <Ionicons name="flame" size={18} color={chrome.accentOnSoft} />
              </View>
              <View style={styles.pulseTextWrap}>
                <View style={styles.pulseTitleRow}>
                  <Text style={[styles.pulseTitle, { color: chrome.label }]}>
                    {t.bookshelf.todayPulse(todayMinutes, dailyGoalMinutes)}
                  </Text>
                  <View style={[styles.streakChip, { backgroundColor: chrome.accentSoft }]}>
                    <Text style={[styles.streakChipText, { color: chrome.accentOnSoft }]}>
                      {t.bookshelf.streakPill(streakDays)}
                    </Text>
                  </View>
                </View>
                <View style={[styles.pulseTrack, { backgroundColor: chrome.fieldBg }]}>
                  <View
                    style={[
                      styles.pulseFill,
                      {
                        backgroundColor: chrome.accentFill,
                        width: `${Math.max(4, goalPct)}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={chrome.secondaryLabel} />
          </TouchableOpacity>

          {/* Hero Featured "Currently Reading" Desk Card */}
          {recentBook && !searchQuery.trim() && formatFilter === 'all' ? (
            <View style={styles.sectionWrap}>
              <Text style={[styles.sectionHeader, { color: chrome.secondaryLabel }]}>
                {t.bookshelf.currentlyReading}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`${t.bookshelf.continueReading} ${recentBook.title}`}
                activeOpacity={0.88}
                onPress={() => onOpenBook(recentBook)}
                style={[styles.heroCard, { backgroundColor: chrome.cardBg }]}
              >
                <View style={[styles.heroShelfTint, { backgroundColor: chrome.shelfLedge }]}>
                  <BookCover
                    book={recentBook}
                    width={92}
                    height={130}
                    progressPercent={progressMap[recentBook.id]?.percent ?? 0}
                  />
                </View>

                <View style={styles.heroBody}>
                  <View style={styles.heroTopMeta}>
                    <Text style={[styles.heroFormatTag, { color: chrome.accentText }]}>
                      {FORMAT_META[recentBook.format].label}
                    </Text>
                    <Text style={[styles.heroTime, { color: chrome.secondaryLabel }]}>
                      {formatRelativeTime(recentBook.lastReadAt, language)}
                    </Text>
                  </View>

                  <Text
                    style={[styles.heroTitle, { color: chrome.label, fontFamily: serifFont }]}
                    numberOfLines={2}
                  >
                    {recentBook.title}
                  </Text>

                  <Text style={[styles.heroAuthor, { color: chrome.secondaryLabel }]} numberOfLines={1}>
                    {recentBook.author} · {t.bookshelf.chapters(recentBook.totalChapters)} ·{' '}
                    {formatWordCount(recentBook.totalWords, language)}
                  </Text>

                  {recentBook.description ? (
                    <Text
                      style={[styles.heroExcerpt, { color: chrome.secondaryLabel }]}
                      numberOfLines={2}
                    >
                      {recentBook.description}
                    </Text>
                  ) : null}

                  <View style={styles.heroFooter}>
                    <View style={styles.heroProgressWrap}>
                      <View style={[styles.progressTrack, { backgroundColor: chrome.fieldBg }]}>
                        <View
                          style={[
                            styles.progressFill,
                            {
                              backgroundColor: chrome.accentFill,
                              width: `${Math.max(4, progressMap[recentBook.id]?.percent ?? 0)}%`,
                            },
                          ]}
                        />
                      </View>
                      <Text style={[styles.progressLabel, { color: chrome.secondaryLabel }]}>
                        {progressMap[recentBook.id]?.percent ?? 0}%
                      </Text>
                    </View>

                    <View style={[styles.heroCtaBtn, { backgroundColor: chrome.accentFill }]}>
                      <Text style={styles.heroCtaText}>{t.bookshelf.continueReading}</Text>
                      <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Search & Format Filter */}
          <View style={[styles.searchBox, { backgroundColor: chrome.fieldBg }]}>
            <Ionicons name="search" size={18} color={chrome.secondaryLabel} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t.bookshelf.searchPlaceholder}
              placeholderTextColor={chrome.secondaryLabel}
              returnKeyType="search"
              accessibilityLabel={t.bookshelf.searchPlaceholder}
              style={[styles.searchInput, { color: chrome.label }]}
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={t.bookshelf.close}
                onPress={() => setSearchQuery('')}
                style={styles.clearBtn}
              >
                <Ionicons name="close-circle" size={18} color={chrome.secondaryLabel} />
              </TouchableOpacity>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {filterOptions.map((opt) => {
              const active = formatFilter === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  onPress={() => setFormatFilter(opt.id)}
                  hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? chrome.accentFill : chrome.cardBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      { color: active ? '#FFFFFF' : chrome.label },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Boutique Shelf Grid or Inset List */}
          <View style={styles.sectionWrap}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionHeader, { color: chrome.secondaryLabel }]}>
                {formatFilter === 'all'
                  ? t.bookshelf.allBooks(sortedBooks.length)
                  : t.bookshelf.filteredBooks(activeFilterLabel, sortedBooks.length)}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={cycleSort}
                style={[styles.sortPill, { backgroundColor: chrome.cardBg }]}
              >
                <Ionicons name="swap-vertical" size={13} color={chrome.accentText} />
                <Text style={[styles.sortPillText, { color: chrome.accentText }]}>
                  {t.bookshelf.sortLabels[sortBy]}
                </Text>
              </TouchableOpacity>
            </View>

            {sortedBooks.length === 0 ? (
              <View style={[styles.emptyState, { backgroundColor: chrome.cardBg }]}>
                <Ionicons name="book-outline" size={40} color={chrome.secondaryLabel} />
                <Text style={[styles.emptyTitle, { color: chrome.label }]}>
                  {t.bookshelf.emptyTitle}
                </Text>
                <Text style={[styles.emptySubtitle, { color: chrome.secondaryLabel }]}>
                  {t.bookshelf.emptySubtitle}
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={onImportBook}
                  style={[styles.emptyImportBtn, { backgroundColor: chrome.accentFill }]}
                >
                  <Ionicons name="document-text-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.importBtnText}>{t.bookshelf.importLocalBtn}</Text>
                </TouchableOpacity>
              </View>
            ) : viewMode === 'grid' ? (
              <View style={[styles.gridWrap, { gap: horizontalGap }]}>
                {sortedBooks.map((book) => {
                  const progress = progressMap[book.id]?.percent ?? 0;
                  return (
                    <View
                      key={book.id}
                      style={[
                        styles.gridCard,
                        { width: cardWidth, backgroundColor: chrome.cardBg },
                      ]}
                    >
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${book.title} ${book.author}`}
                        activeOpacity={0.86}
                        onPress={() => onOpenBook(book)}
                        onLongPress={() => {
                          setConfirmDelete(false);
                          setSelectedBook(book);
                        }}
                        style={[styles.coverStage, { backgroundColor: chrome.shelfLedge }]}
                      >
                        <BookCover
                          book={book}
                          width={coverWidth}
                          height={coverHeight}
                          progressPercent={book.isFinished ? 100 : progress}
                        />
                        {book.isFavorite ? (
                          <View style={[styles.favCornerBadge, { backgroundColor: chrome.accentFill }]}>
                            <Ionicons name="star" size={11} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </TouchableOpacity>

                      <View style={styles.gridMeta}>
                        <View style={styles.gridTitleRow}>
                          <Text
                            style={[styles.gridTitle, { color: chrome.label }]}
                            numberOfLines={1}
                          >
                            {book.title}
                          </Text>
                          <TouchableOpacity
                            accessibilityRole="button"
                            accessibilityLabel={t.bookshelf.bookDetails}
                            onPress={() => {
                              setConfirmDelete(false);
                              setSelectedBook(book);
                            }}
                            style={styles.moreIconBtn}
                          >
                            <Ionicons
                              name="ellipsis-horizontal"
                              size={16}
                              color={chrome.secondaryLabel}
                            />
                          </TouchableOpacity>
                        </View>
                        <Text
                          style={[styles.gridSub, { color: chrome.secondaryLabel }]}
                          numberOfLines={1}
                        >
                          {book.author}
                        </Text>
                        <Text
                          style={[
                            styles.gridProgressText,
                            {
                              color:
                                book.isFinished || progress > 0
                                  ? chrome.accentText
                                  : chrome.secondaryLabel,
                            },
                          ]}
                        >
                          {book.isFinished
                            ? `✓ ${t.bookshelf.finishedBadge}`
                            : progress > 0
                            ? t.bookshelf.readPercent(progress)
                            : t.bookshelf.notStarted}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={[styles.insetListGroup, { backgroundColor: chrome.cardBg }]}>
                {sortedBooks.map((book, idx) => {
                  const statsInfo = getBookStats(book.id);
                  const percent = statsInfo.progress?.percent ?? 0;
                  const formatMeta = FORMAT_META[book.format];
                  const isLast = idx === sortedBooks.length - 1;
                  return (
                    <View key={book.id}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`${book.title} ${book.author}`}
                        activeOpacity={0.82}
                        onPress={() => onOpenBook(book)}
                        style={styles.listRow}
                      >
                        <BookCover
                          book={book}
                          width={56}
                          height={78}
                          compact
                          progressPercent={book.isFinished ? 100 : percent}
                        />
                        <View style={styles.listBody}>
                          <Text
                            style={[styles.listTitle, { color: chrome.label }]}
                            numberOfLines={1}
                          >
                            {book.isFavorite ? '★ ' : ''}
                            {book.title}
                          </Text>
                          <Text style={[styles.listMeta, { color: chrome.secondaryLabel }]}>
                            {book.author} · {t.bookshelf.chapters(book.totalChapters)} ·{' '}
                            {formatWordCount(book.totalWords, language)}
                          </Text>
                          <View style={styles.listBottomRow}>
                            <View style={[styles.miniTag, { backgroundColor: formatMeta.bg }]}>
                              <Text style={[styles.miniTagText, { color: formatMeta.color }]}>
                                {formatMeta.label}
                              </Text>
                            </View>
                            {statsInfo.annotationCount > 0 ? (
                              <Text
                                style={[styles.listStatText, { color: chrome.secondaryLabel }]}
                              >
                                {t.bookshelf.notesCount(statsInfo.annotationCount)}
                              </Text>
                            ) : null}
                            <View style={styles.listProgressSpacer} />
                            <Text style={[styles.listPercent, { color: chrome.accentText }]}>
                              {book.isFinished
                                ? `✓ ${t.bookshelf.finishedBadge}`
                                : percent > 0
                                ? t.bookshelf.readPercent(percent)
                                : t.bookshelf.newlyAdded}
                            </Text>
                          </View>
                        </View>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={t.bookshelf.bookDetails}
                          onPress={() => {
                            setConfirmDelete(false);
                            setSelectedBook(book);
                          }}
                          style={styles.rowActionBtn}
                        >
                          <Ionicons
                            name="ellipsis-horizontal"
                            size={18}
                            color={chrome.secondaryLabel}
                          />
                        </TouchableOpacity>
                      </TouchableOpacity>
                      {!isLast ? (
                        <View
                          style={[styles.rowSeparator, { backgroundColor: chrome.separator }]}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </ScrollView>
      </View>

      {/* Book Details Sheet */}
      <Modal
        visible={selectedBook !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedBook(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setSelectedBook(null)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: chrome.elevatedBg }]}
            onPress={() => {}}
          >
            <View style={styles.grabberRow}>
              <View style={[styles.grabber, { backgroundColor: chrome.grabber }]} />
            </View>

            <View style={[styles.sheetNavBar, { borderBottomColor: chrome.separator }]}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setSelectedBook(null)}
                style={styles.sheetNavBtn}
              >
                <Text style={[styles.sheetNavCancel, { color: chrome.accentText }]}>
                  {t.bookshelf.close}
                </Text>
              </TouchableOpacity>
              <Text style={[styles.sheetNavTitle, { color: chrome.label }]}>
                {t.bookshelf.bookDetails}
              </Text>
              <View style={styles.sheetNavBtn} />
            </View>

            {selectedBook ? (
              <View style={styles.sheetContent}>
                <View style={styles.sheetTop}>
                  <BookCover
                    book={selectedBook}
                    width={70}
                    height={98}
                    compact
                    progressPercent={
                      selectedBook.isFinished ? 100 : progressMap[selectedBook.id]?.percent ?? 0
                    }
                  />
                  <View style={styles.sheetInfo}>
                    <Text style={[styles.sheetTitle, { color: chrome.label }]}>
                      {selectedBook.title}
                    </Text>
                    <Text style={[styles.sheetSub, { color: chrome.secondaryLabel }]}>
                      {t.bookshelf.authorLabel}：{selectedBook.author}
                    </Text>
                    <Text style={[styles.sheetSub, { color: chrome.secondaryLabel }]}>
                      {selectedBook.format.toUpperCase()} ·{' '}
                      {t.bookshelf.chapters(selectedBook.totalChapters)} ·{' '}
                      {formatFileSize(selectedBook.fileSize)}
                    </Text>
                    <Text style={[styles.sheetSub, { color: chrome.secondaryLabel }]}>
                      {t.bookshelf.readPercent(progressMap[selectedBook.id]?.percent ?? 0)} ·{' '}
                      {t.bookshelf.bookmarksCount(getBookStats(selectedBook.id).bookmarkCount)} ·{' '}
                      {t.bookshelf.notesCount(getBookStats(selectedBook.id).annotationCount)}
                    </Text>
                  </View>
                </View>

                {selectedBook.description ? (
                  <Text style={[styles.sheetDesc, { color: chrome.secondaryLabel }]}>
                    {selectedBook.description}
                  </Text>
                ) : null}

                {/* Favorite & Finished quick status toggles */}
                <View style={styles.metaToggleRow}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => {
                      const nextVal = !selectedBook.isFavorite;
                      onUpdateBookMeta(selectedBook.id, { isFavorite: nextVal });
                      setSelectedBook({ ...selectedBook, isFavorite: nextVal });
                    }}
                    style={[
                      styles.metaToggleBtn,
                      {
                        backgroundColor: selectedBook.isFavorite
                          ? chrome.accentSoft
                          : chrome.fieldBg,
                      },
                    ]}
                  >
                    <Ionicons
                      name={selectedBook.isFavorite ? 'star' : 'star-outline'}
                      size={17}
                      color={selectedBook.isFavorite ? chrome.accentOnSoft : chrome.label}
                    />
                    <Text
                      style={[
                        styles.metaToggleText,
                        { color: selectedBook.isFavorite ? chrome.accentOnSoft : chrome.label },
                      ]}
                    >
                      {selectedBook.isFavorite
                        ? t.bookshelf.unfavoriteBtn
                        : t.bookshelf.favoriteBtn}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => {
                      const nextVal = !selectedBook.isFinished;
                      onUpdateBookMeta(selectedBook.id, { isFinished: nextVal });
                      setSelectedBook({ ...selectedBook, isFinished: nextVal });
                    }}
                    style={[
                      styles.metaToggleBtn,
                      {
                        backgroundColor: selectedBook.isFinished
                          ? chrome.accentSoft
                          : chrome.fieldBg,
                      },
                    ]}
                  >
                    <Ionicons
                      name={selectedBook.isFinished ? 'checkmark-circle' : 'checkmark-circle-outline'}
                      size={17}
                      color={selectedBook.isFinished ? chrome.accentOnSoft : chrome.label}
                    />
                    <Text
                      style={[
                        styles.metaToggleText,
                        { color: selectedBook.isFinished ? chrome.accentOnSoft : chrome.label },
                      ]}
                    >
                      {selectedBook.isFinished
                        ? t.bookshelf.markReadingBtn
                        : t.bookshelf.markFinishedBtn}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.sheetButtons}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={() => {
                      const target = selectedBook;
                      setSelectedBook(null);
                      onOpenBook(target);
                    }}
                    style={[styles.sheetPrimaryBtn, { backgroundColor: chrome.accentFill }]}
                  >
                    <Ionicons name="book-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.sheetPrimaryText}>{t.bookshelf.startReading}</Text>
                  </TouchableOpacity>

                  {!confirmDelete ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => setConfirmDelete(true)}
                      style={[
                        styles.sheetDestructiveOutlineBtn,
                        { backgroundColor: chrome.fieldBg },
                      ]}
                    >
                      <Ionicons name="trash-outline" size={18} color={chrome.destructiveText} />
                      <Text style={[styles.sheetDangerText, { color: chrome.destructiveText }]}>
                        {t.bookshelf.removeFromShelf}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.confirmRow}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => setConfirmDelete(false)}
                        style={[styles.confirmCancelBtn, { backgroundColor: chrome.fieldBg }]}
                      >
                        <Text style={[styles.confirmCancelText, { color: chrome.label }]}>
                          {t.bookshelf.cancel}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        accessibilityRole="button"
                        onPress={() => {
                          const id = selectedBook.id;
                          setSelectedBook(null);
                          setConfirmDelete(false);
                          onDeleteBook(id);
                        }}
                        style={[
                          styles.confirmDeleteBtn,
                          { backgroundColor: chrome.destructiveFill },
                        ]}
                      >
                        <Ionicons name="trash" size={17} color="#FFFFFF" />
                        <Text style={styles.sheetPrimaryText}>
                          {t.bookshelf.confirmDeleteBook}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  maxWidthWrap: {
    flex: 1,
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 12,
  },
  titleColumn: {
    flex: 1,
  },
  greetingText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    marginBottom: 2,
  },
  largeTitle: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  toolbarIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 22,
  },
  importBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  statusBanner: {
    marginHorizontal: 20,
    marginBottom: 10,
    paddingLeft: 14,
    paddingRight: 4,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusBannerText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  dismissStatusBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 2,
  },
  pulseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    marginBottom: 18,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  pulseLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pulseIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseTextWrap: {
    flex: 1,
    gap: 6,
  },
  pulseTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  pulseTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  streakChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  streakChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pulseTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  pulseFill: {
    height: '100%',
    borderRadius: 3,
  },
  sectionWrap: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionHeader: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    marginLeft: 2,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 28,
    borderRadius: 14,
  },
  sortPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  favCornerBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaToggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  metaToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 44,
    borderRadius: 12,
  },
  metaToggleText: {
    fontSize: 14,
    fontWeight: '600',
  },
  heroCard: {
    flexDirection: 'row',
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  heroShelfTint: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBody: {
    flex: 1,
    padding: 16,
    justifyContent: 'space-between',
    gap: 6,
  },
  heroTopMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroFormatTag: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroTime: {
    fontSize: 12,
  },
  heroTitle: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700',
  },
  heroAuthor: {
    fontSize: 13,
    lineHeight: 18,
  },
  heroExcerpt: {
    fontSize: 12,
    lineHeight: 18,
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
    gap: 10,
  },
  heroProgressWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  progressTrack: {
    flex: 1,
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '600',
    minWidth: 30,
  },
  heroCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 13,
    height: 34,
    borderRadius: 17,
  },
  heroCtaText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 4,
    height: 44,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    paddingVertical: 0,
  },
  clearBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  filterChip: {
    paddingHorizontal: 15,
    minHeight: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridCard: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  coverStage: {
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridMeta: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 2,
  },
  gridTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gridTitle: {
    flex: 1,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600',
  },
  moreIconBtn: {
    width: 32,
    height: 28,
    marginRight: -6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridSub: {
    fontSize: 12,
    lineHeight: 16,
  },
  gridProgressText: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  insetListGroup: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  rowSeparator: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 82,
  },
  listBody: {
    flex: 1,
    gap: 4,
  },
  listTitle: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '600',
  },
  listMeta: {
    fontSize: 13,
    lineHeight: 18,
  },
  listBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  miniTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  miniTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  listStatText: {
    fontSize: 12,
  },
  listProgressSpacer: {
    flex: 1,
  },
  listPercent: {
    fontSize: 13,
    fontWeight: '600',
  },
  rowActionBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -6,
  },
  emptyState: {
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },
  emptyImportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    height: 44,
    borderRadius: 22,
    marginTop: 6,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 540,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingBottom: 28,
    overflow: 'hidden',
  },
  grabberRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
  sheetNavBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sheetNavBtn: {
    minWidth: 56,
    height: 44,
    justifyContent: 'center',
  },
  sheetNavCancel: {
    fontSize: 17,
    fontWeight: '400',
  },
  sheetNavTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  sheetContent: {
    padding: 20,
    gap: 16,
  },
  sheetTop: {
    flexDirection: 'row',
    gap: 16,
  },
  sheetInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 4,
  },
  sheetTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  sheetSub: {
    fontSize: 13,
    lineHeight: 18,
  },
  sheetDesc: {
    fontSize: 14,
    lineHeight: 21,
  },
  sheetButtons: {
    gap: 10,
    marginTop: 4,
  },
  sheetPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 50,
    borderRadius: 14,
  },
  sheetPrimaryText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  sheetDestructiveOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 48,
    borderRadius: 14,
  },
  sheetDangerText: {
    fontSize: 16,
    fontWeight: '600',
  },
  confirmRow: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmCancelBtn: {
    width: 96,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmCancelText: {
    fontSize: 16,
    fontWeight: '600',
  },
  confirmDeleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    borderRadius: 14,
  },
});
