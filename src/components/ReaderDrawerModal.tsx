import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { READER_THEMES } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { Annotation, AppLanguage, Bookmark, Chapter, ReaderThemeId } from '../types/book';
import { formatRelativeTime, formatWordCount } from '../utils/formatters';

interface ReaderDrawerModalProps {
  visible: boolean;
  initialTab?: 'toc' | 'bookmarks' | 'notes';
  bookTitle: string;
  chapters: Chapter[];
  currentChapterIndex: number;
  bookmarks: Bookmark[];
  annotations: Annotation[];
  themeId: ReaderThemeId;
  language?: AppLanguage;
  onSelectChapter: (chapterIndex: number) => void;
  onSelectAnnotation: (chapterIndex: number, blockIndex: number) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  onDeleteAnnotation: (annotationId: string) => void;
  onExportNotes?: () => void;
  onClose: () => void;
}

export const ReaderDrawerModal: React.FC<ReaderDrawerModalProps> = ({
  visible,
  initialTab = 'toc',
  bookTitle,
  chapters,
  currentChapterIndex,
  bookmarks,
  annotations,
  themeId,
  language = 'zh',
  onSelectChapter,
  onSelectAnnotation,
  onDeleteBookmark,
  onDeleteAnnotation,
  onExportNotes,
  onClose,
}) => {
  const theme = READER_THEMES[themeId];
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<'toc' | 'bookmarks' | 'notes'>(initialTab);
  const [exportedFeedback, setExportedFeedback] = useState(false);

  React.useEffect(() => {
    if (visible) {
      setActiveTab(initialTab);
      setExportedFeedback(false);
    }
  }, [visible, initialTab]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: theme.elevatedSurface }]}
          onPress={() => {}}
        >
          <View style={styles.grabberRow}>
            <View style={[styles.grabber, { backgroundColor: theme.grabber }]} />
          </View>

          <View style={styles.header}>
            <View style={styles.headerTextWrap}>
              <Text style={[styles.bookTitle, { color: theme.text }]} numberOfLines={1}>
                {bookTitle}
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                {t.bookshelf.chapters(chapters.length)} · {t.bookshelf.bookmarksCount(bookmarks.length)} ·{' '}
                {t.bookshelf.notesCount(annotations.length)}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.settings.done}
              onPress={onClose}
              style={styles.doneBtn}
            >
              <Text style={[styles.doneText, { color: theme.accent }]}>{t.settings.done}</Text>
            </TouchableOpacity>
          </View>

          {/* Apple-style Segmented Control */}
          <View style={styles.segmentWrap}>
            <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
              {[
                { id: 'toc' as const, label: `${t.reader.toc} (${chapters.length})` },
                { id: 'bookmarks' as const, label: `${t.reader.drawerBookmarks} (${bookmarks.length})` },
                { id: 'notes' as const, label: `${t.reader.drawerNotes} (${annotations.length})` },
              ].map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => setActiveTab(tab.id)}
                    style={[
                      styles.tabBtn,
                      active && [
                        styles.tabBtnActive,
                        { backgroundColor: theme.segmentSelected },
                      ],
                    ]}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        {
                          color: active ? theme.text : theme.textSecondary,
                          fontWeight: active ? '600' : '500',
                        },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {activeTab === 'notes' && annotations.length > 0 && onExportNotes ? (
            <View style={styles.exportRow}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  onExportNotes();
                  setExportedFeedback(true);
                }}
                style={[styles.exportBtn, { backgroundColor: theme.accentSoft }]}
              >
                <Ionicons name="share-outline" size={16} color={theme.accent} />
                <Text style={[styles.exportBtnText, { color: theme.accent }]}>
                  {exportedFeedback ? t.reader.exportedNotice : `${t.reader.exportNotes} (Markdown)`}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <ScrollView style={styles.listScroll} contentContainerStyle={styles.listContent}>
            {activeTab === 'toc' ? (
              chapters.map((chapter) => {
                const isCurrent = chapter.index === currentChapterIndex;
                return (
                  <TouchableOpacity
                    key={chapter.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isCurrent }}
                    onPress={() => {
                      onSelectChapter(chapter.index);
                      onClose();
                    }}
                    style={[
                      styles.tocRow,
                      {
                        borderBottomColor: theme.border,
                        backgroundColor: isCurrent ? theme.accentSoft : 'transparent',
                      },
                    ]}
                  >
                    <View style={styles.tocLeft}>
                      <Text
                        style={[
                          styles.tocTitle,
                          {
                            color: isCurrent ? theme.accent : theme.text,
                            fontWeight: isCurrent ? '600' : '400',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {chapter.title}
                      </Text>
                      <Text style={[styles.tocMeta, { color: theme.textSecondary }]}>
                        {formatWordCount(chapter.wordCount, language)}
                      </Text>
                    </View>
                    {isCurrent ? (
                      <Ionicons name="checkmark" size={18} color={theme.accent} />
                    ) : (
                      <Ionicons name="chevron-forward" size={16} color={theme.textSecondary} />
                    )}
                  </TouchableOpacity>
                );
              })
            ) : activeTab === 'bookmarks' ? (
              bookmarks.length === 0 ? (
                <View style={styles.emptyBox}>
                  <Ionicons name="bookmark-outline" size={34} color={theme.textSecondary} />
                  <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                    {t.reader.emptyBookmarks}
                  </Text>
                </View>
              ) : (
                bookmarks.map((bm) => (
                  <TouchableOpacity
                    key={bm.id}
                    accessibilityRole="button"
                    onPress={() => {
                      onSelectChapter(bm.chapterIndex);
                      onClose();
                    }}
                    style={[
                      styles.cardItem,
                      { backgroundColor: theme.background, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.cardHeader}>
                      <Text style={[styles.cardTitle, { color: theme.accent }]} numberOfLines={1}>
                        {bm.chapterTitle}
                      </Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={t.reader.deleteBtn}
                        onPress={() => onDeleteBookmark(bm.id)}
                        style={styles.cardDeleteBtn}
                      >
                        <Ionicons name="trash-outline" size={17} color={theme.destructiveText} />
                      </TouchableOpacity>
                    </View>
                    <Text style={[styles.cardExcerpt, { color: theme.text }]} numberOfLines={2}>
                      {bm.excerpt}
                    </Text>
                    <Text style={[styles.cardTime, { color: theme.textSecondary }]}>
                      {formatRelativeTime(bm.createdAt, language)}
                    </Text>
                  </TouchableOpacity>
                ))
              )
            ) : annotations.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="create-outline" size={34} color={theme.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  {t.reader.emptyNotes}
                </Text>
              </View>
            ) : (
              annotations.map((ann) => {
                const colorStyle = theme.highlights[ann.color];
                return (
                  <TouchableOpacity
                    key={ann.id}
                    accessibilityRole="button"
                    onPress={() => {
                      onSelectAnnotation(ann.chapterIndex, ann.blockIndex);
                      onClose();
                    }}
                    style={[
                      styles.cardItem,
                      { backgroundColor: theme.background, borderColor: theme.border },
                    ]}
                  >
                    <View style={styles.cardHeader}>
                      <Text
                        style={[styles.cardTitle, { color: theme.textSecondary }]}
                        numberOfLines={1}
                      >
                        {ann.chapterTitle}
                      </Text>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={t.reader.deleteBtn}
                        onPress={() => onDeleteAnnotation(ann.id)}
                        style={styles.cardDeleteBtn}
                      >
                        <Ionicons name="trash-outline" size={17} color={theme.destructiveText} />
                      </TouchableOpacity>
                    </View>
                    <View
                      style={[
                        styles.quoteBox,
                        { backgroundColor: colorStyle.bg, borderLeftColor: colorStyle.border },
                      ]}
                    >
                      <Text style={[styles.quoteText, { color: theme.text }]} numberOfLines={3}>
                        {ann.quote}
                      </Text>
                    </View>
                    {ann.note ? (
                      <Text style={[styles.noteText, { color: theme.text }]}>
                        {t.reader.notePrefix}
                        {ann.note}
                      </Text>
                    ) : null}
                    <Text style={[styles.cardTime, { color: theme.textSecondary }]}>
                      {formatRelativeTime(ann.updatedAt, language)}
                    </Text>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sheet: {
    width: '100%',
    maxWidth: 560,
    height: '80%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
  },
  bookTitle: {
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '600',
  },
  subtitle: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  doneBtn: {
    minWidth: 48,
    height: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  doneText: {
    fontSize: 17,
    fontWeight: '600',
  },
  segmentWrap: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  exportRow: {
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 11,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  segmentTrack: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    height: 40,
    gap: 2,
  },
  tabBtn: {
    flex: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 13,
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 10,
  },
  tocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    minHeight: 54,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderRadius: 10,
  },
  tocLeft: {
    flex: 1,
    gap: 2,
    paddingRight: 10,
  },
  tocTitle: {
    fontSize: 16,
    lineHeight: 21,
  },
  tocMeta: {
    fontSize: 12,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 21,
  },
  cardItem: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
  },
  cardDeleteBtn: {
    width: 36,
    height: 36,
    marginRight: -6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardExcerpt: {
    fontSize: 15,
    lineHeight: 22,
  },
  quoteBox: {
    borderLeftWidth: 3,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  quoteText: {
    fontSize: 14,
    lineHeight: 21,
  },
  noteText: {
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '500',
  },
  cardTime: {
    fontSize: 12,
  },
});
