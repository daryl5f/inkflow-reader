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
  useColorScheme,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BookCover } from '../components/BookCover';
import { APP_CHROME_THEMES, FORMAT_META } from '../constants/themes';
import {
  Annotation,
  Book,
  BookFormat,
  Bookmark,
  ReadingProgress,
} from '../types/book';
import { formatFileSize, formatRelativeTime, formatWordCount } from '../utils/formatters';

interface BookshelfScreenProps {
  books: Book[];
  progressMap: Record<string, ReadingProgress>;
  bookmarks: Bookmark[];
  annotations: Annotation[];
  importing: boolean;
  statusMessage: string | null;
  onDismissStatus: () => void;
  onImportBook: () => void;
  onOpenBook: (book: Book) => void;
  onDeleteBook: (bookId: string) => void;
}

const FILTER_OPTIONS: { id: 'all' | BookFormat; label: string }[] = [
  { id: 'all', label: '全部' },
  { id: 'txt', label: 'TXT' },
  { id: 'epub', label: 'EPUB' },
  { id: 'pdf', label: 'PDF' },
  { id: 'md', label: 'Markdown' },
];

export const BookshelfScreen: React.FC<BookshelfScreenProps> = ({
  books,
  progressMap,
  bookmarks,
  annotations,
  importing,
  statusMessage,
  onDismissStatus,
  onImportBook,
  onOpenBook,
  onDeleteBook,
}) => {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const colorScheme = useColorScheme();
  const chrome = colorScheme === 'dark' ? APP_CHROME_THEMES.dark : APP_CHROME_THEMES.light;

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [formatFilter, setFormatFilter] = useState<'all' | BookFormat>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const sortedBooks = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return [...books]
      .filter((b) => (formatFilter === 'all' ? true : b.format === formatFilter))
      .filter((b) => {
        if (!query) return true;
        return (
          b.title.toLowerCase().includes(query) ||
          b.author.toLowerCase().includes(query) ||
          b.fileName.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => b.lastReadAt - a.lastReadAt);
  }, [books, formatFilter, searchQuery]);

  const recentBook = useMemo(() => {
    if (books.length === 0) return null;
    return [...books].sort((a, b) => b.lastReadAt - a.lastReadAt)[0];
  }, [books]);

  const gridColumns = width >= 680 ? 4 : width >= 430 ? 3 : 2;
  const horizontalGap = 16;
  const contentWidth = Math.min(width, 760) - 40;
  const coverWidth = Math.floor((contentWidth - horizontalGap * (gridColumns - 1)) / gridColumns);
  const coverHeight = Math.round(coverWidth * 1.4);

  const getBookStats = (bookId: string) => ({
    progress: progressMap[bookId],
    bookmarkCount: bookmarks.filter((bm) => bm.bookId === bookId).length,
    annotationCount: annotations.filter((a) => a.bookId === bookId).length,
  });

  return (
    <View style={[styles.root, { backgroundColor: chrome.groupedBg, paddingTop: insets.top }]}>
      <View style={styles.maxWidthWrap}>
        {/* iOS Large Title Navigation Header */}
        <View style={styles.header}>
          <View style={styles.titleColumn}>
            <Text accessibilityRole="header" style={[styles.largeTitle, { color: chrome.label }]}>
              书架
            </Text>
            <Text style={[styles.subtitle, { color: chrome.secondaryLabel }]}>
              {books.length} 本本地藏书 · TXT / EPUB / PDF / MD
            </Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={viewMode === 'grid' ? '切换为列表视图' : '切换为封面网格'}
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
              accessibilityLabel="导入本地图书"
              onPress={onImportBook}
              disabled={importing}
              style={[styles.importBtn, { backgroundColor: chrome.accentFill }]}
            >
              {importing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                  <Text style={styles.importBtnText}>导入</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Explicit-dismiss inline feedback banner (accessibility.md > Cognitive) */}
        {statusMessage ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.statusBanner,
              { backgroundColor: chrome.accentSoft, borderColor: chrome.separator },
            ]}
          >
            <Ionicons name="checkmark-circle" size={18} color={chrome.accentOnSoft} />
            <Text style={[styles.statusBannerText, { color: chrome.label }]}>
              {statusMessage}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="关闭提示"
              onPress={onDismissStatus}
              style={styles.dismissStatusBtn}
            >
              <Ionicons name="close" size={18} color={chrome.secondaryLabel} />
            </TouchableOpacity>
          </View>
        ) : null}

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 24) + 20 },
          ]}
        >
          {/* iOS Search Field */}
          <View style={[styles.searchBox, { backgroundColor: chrome.fieldBg }]}>
            <Ionicons name="search" size={18} color={chrome.secondaryLabel} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="搜索书名、作者或文件名"
              placeholderTextColor={chrome.secondaryLabel}
              returnKeyType="search"
              accessibilityLabel="搜索书架图书"
              style={[styles.searchInput, { color: chrome.label }]}
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="清空搜索"
                onPress={() => setSearchQuery('')}
                style={styles.clearBtn}
              >
                <Ionicons name="close-circle" size={18} color={chrome.secondaryLabel} />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Format Filter Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FILTER_OPTIONS.map((opt) => {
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

          {/* Continue Reading Spotlight */}
          {recentBook && !searchQuery.trim() && formatFilter === 'all' ? (
            <View style={styles.sectionWrap}>
              <Text style={[styles.sectionHeader, { color: chrome.secondaryLabel }]}>正在阅读</Text>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`继续阅读 ${recentBook.title}，已读 ${progressMap[recentBook.id]?.percent ?? 0}%`}
                activeOpacity={0.84}
                onPress={() => onOpenBook(recentBook)}
                style={[styles.spotlightCard, { backgroundColor: chrome.cardBg }]}
              >
                <BookCover book={recentBook} width={76} height={106} compact />
                <View style={styles.spotlightBody}>
                  <View style={styles.spotlightTopRow}>
                    <Text style={[styles.spotlightTag, { color: chrome.accentText }]}>
                      {FORMAT_META[recentBook.format].label}
                    </Text>
                    <Text style={[styles.spotlightTime, { color: chrome.secondaryLabel }]}>
                      {formatRelativeTime(recentBook.lastReadAt)}
                    </Text>
                  </View>
                  <Text style={[styles.spotlightTitle, { color: chrome.label }]} numberOfLines={2}>
                    {recentBook.title}
                  </Text>
                  <Text
                    style={[styles.spotlightAuthor, { color: chrome.secondaryLabel }]}
                    numberOfLines={1}
                  >
                    {recentBook.author} · {recentBook.totalChapters} 章节 ·{' '}
                    {formatWordCount(recentBook.totalWords)}
                  </Text>

                  <View style={styles.spotlightFooter}>
                    <View style={styles.progressTrackWrap}>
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
                    <View style={[styles.continuePill, { backgroundColor: chrome.accentSoft }]}>
                      <Text style={[styles.continuePillText, { color: chrome.accentOnSoft }]}>
                        继续阅读
                      </Text>
                      <Ionicons name="chevron-forward" size={14} color={chrome.accentOnSoft} />
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Library Collection */}
          <View style={styles.sectionWrap}>
            <Text style={[styles.sectionHeader, { color: chrome.secondaryLabel }]}>
              {formatFilter === 'all' ? '全部图书' : `${formatFilter.toUpperCase()} 图书`}（
              {sortedBooks.length}）
            </Text>

            {sortedBooks.length === 0 ? (
              <View style={[styles.emptyState, { backgroundColor: chrome.cardBg }]}>
                <Ionicons name="book-outline" size={40} color={chrome.secondaryLabel} />
                <Text style={[styles.emptyTitle, { color: chrome.label }]}>暂无匹配的图书</Text>
                <Text style={[styles.emptySubtitle, { color: chrome.secondaryLabel }]}>
                  点击下方按钮从设备导入 TXT、EPUB、PDF 或 Markdown 文件。
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={onImportBook}
                  style={[styles.emptyImportBtn, { backgroundColor: chrome.accentFill }]}
                >
                  <Ionicons name="document-text-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.importBtnText}>导入本地图书</Text>
                </TouchableOpacity>
              </View>
            ) : viewMode === 'grid' ? (
              <View style={[styles.gridWrap, { gap: horizontalGap }]}>
                {sortedBooks.map((book) => {
                  const progress = progressMap[book.id]?.percent ?? 0;
                  return (
                    <View key={book.id} style={[styles.gridItem, { width: coverWidth }]}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`打开《${book.title}》，${book.author}，已读 ${progress}%`}
                        activeOpacity={0.85}
                        onPress={() => onOpenBook(book)}
                        onLongPress={() => {
                          setConfirmDelete(false);
                          setSelectedBook(book);
                        }}
                      >
                        <BookCover book={book} width={coverWidth} height={coverHeight} />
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
                            accessibilityLabel={`查看《${book.title}》详情与管理选项`}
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
                          {progress > 0 ? `已读 ${progress}%` : '未开始'} · {book.author}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            ) : (
              <View style={[styles.insetListGroup, { backgroundColor: chrome.cardBg }]}>
                {sortedBooks.map((book, idx) => {
                  const stats = getBookStats(book.id);
                  const percent = stats.progress?.percent ?? 0;
                  const formatMeta = FORMAT_META[book.format];
                  const isLast = idx === sortedBooks.length - 1;
                  return (
                    <View key={book.id}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={`打开《${book.title}》，${book.author}，已读 ${percent}%`}
                        activeOpacity={0.82}
                        onPress={() => onOpenBook(book)}
                        style={styles.listRow}
                      >
                        <BookCover book={book} width={54} height={76} compact />
                        <View style={styles.listBody}>
                          <Text
                            style={[styles.listTitle, { color: chrome.label }]}
                            numberOfLines={1}
                          >
                            {book.title}
                          </Text>
                          <Text style={[styles.listMeta, { color: chrome.secondaryLabel }]}>
                            {book.author} · {book.totalChapters} 章 ·{' '}
                            {formatWordCount(book.totalWords)}
                          </Text>
                          <View style={styles.listBottomRow}>
                            <View style={[styles.miniTag, { backgroundColor: formatMeta.bg }]}>
                              <Text style={[styles.miniTagText, { color: formatMeta.color }]}>
                                {formatMeta.label}
                              </Text>
                            </View>
                            {stats.annotationCount > 0 ? (
                              <Text
                                style={[styles.listStatText, { color: chrome.secondaryLabel }]}
                              >
                                {stats.annotationCount} 笔记
                              </Text>
                            ) : null}
                            <View style={styles.listProgressSpacer} />
                            <Text style={[styles.listPercent, { color: chrome.accentText }]}>
                              {percent > 0 ? `已读 ${percent}%` : '新导入'}
                            </Text>
                          </View>
                        </View>
                        <TouchableOpacity
                          accessibilityRole="button"
                          accessibilityLabel={`管理《${book.title}》`}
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

      {/* Apple HIG Sheet: Book Details & Safe Destructive Confirmation */}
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
                accessibilityLabel="关闭图书详情"
                onPress={() => setSelectedBook(null)}
                style={styles.sheetNavBtn}
              >
                <Text style={[styles.sheetNavCancel, { color: chrome.accentText }]}>关闭</Text>
              </TouchableOpacity>
              <Text style={[styles.sheetNavTitle, { color: chrome.label }]}>图书详情</Text>
              <View style={styles.sheetNavBtn} />
            </View>

            {selectedBook ? (
              <View style={styles.sheetContent}>
                <View style={styles.sheetTop}>
                  <BookCover book={selectedBook} width={68} height={96} compact />
                  <View style={styles.sheetInfo}>
                    <Text style={[styles.sheetTitle, { color: chrome.label }]}>
                      {selectedBook.title}
                    </Text>
                    <Text style={[styles.sheetSub, { color: chrome.secondaryLabel }]}>
                      作者：{selectedBook.author}
                    </Text>
                    <Text style={[styles.sheetSub, { color: chrome.secondaryLabel }]}>
                      {selectedBook.format.toUpperCase()} · {selectedBook.totalChapters} 章节 ·{' '}
                      {formatFileSize(selectedBook.fileSize)}
                    </Text>
                    <Text style={[styles.sheetSub, { color: chrome.secondaryLabel }]}>
                      进度 {progressMap[selectedBook.id]?.percent ?? 0}% ·{' '}
                      {getBookStats(selectedBook.id).bookmarkCount} 书签 ·{' '}
                      {getBookStats(selectedBook.id).annotationCount} 笔记
                    </Text>
                  </View>
                </View>

                {selectedBook.description ? (
                  <Text style={[styles.sheetDesc, { color: chrome.secondaryLabel }]}>
                    {selectedBook.description}
                  </Text>
                ) : null}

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
                    <Text style={styles.sheetPrimaryText}>开始阅读</Text>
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
                        移出书架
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
                          取消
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
                        <Text style={styles.sheetPrimaryText}>确认删除本书及笔记</Text>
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
    paddingTop: 12,
    paddingBottom: 12,
    gap: 12,
  },
  titleColumn: {
    flex: 1,
  },
  largeTitle: {
    fontSize: 34,
    lineHeight: 41,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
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
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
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
    paddingTop: 4,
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
    marginBottom: 20,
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
  sectionWrap: {
    marginBottom: 22,
  },
  sectionHeader: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    marginBottom: 10,
    marginLeft: 2,
  },
  spotlightCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 16,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  spotlightBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  spotlightTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  spotlightTag: {
    fontSize: 12,
    fontWeight: '700',
  },
  spotlightTime: {
    fontSize: 12,
  },
  spotlightTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
    marginTop: 2,
  },
  spotlightAuthor: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  spotlightFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 10,
  },
  progressTrackWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    minWidth: 32,
  },
  continuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 32,
    borderRadius: 16,
    gap: 2,
  },
  continuePillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    marginBottom: 14,
  },
  gridMeta: {
    marginTop: 8,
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
    height: 32,
    marginRight: -6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridSub: {
    fontSize: 12,
    lineHeight: 16,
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
    marginLeft: 80,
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
