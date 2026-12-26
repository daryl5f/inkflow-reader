import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { READER_THEMES } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { searchInChapters } from '../parsers/search';
import { AppLanguage, Chapter, ReaderThemeId } from '../types/book';

interface SearchModalProps {
  visible: boolean;
  chapters: Chapter[];
  themeId: ReaderThemeId;
  language?: AppLanguage;
  onSelectResult: (chapterIndex: number, blockIndex: number) => void;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  visible,
  chapters,
  themeId,
  language = 'zh',
  onSelectResult,
  onClose,
}) => {
  const theme = READER_THEMES[themeId];
  const t = TRANSLATIONS[language];
  const [query, setQuery] = useState('');

  const results = useMemo(() => searchInChapters(chapters, query), [chapters, query]);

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
            <View style={[styles.inputWrap, { backgroundColor: theme.segmentTrack }]}>
              <Ionicons name="search" size={18} color={theme.textSecondary} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder={t.reader.searchPlaceholder}
                placeholderTextColor={theme.textSecondary}
                returnKeyType="search"
                autoFocus
                accessibilityLabel={t.reader.searchPlaceholder}
                style={[styles.input, { color: theme.text }]}
              />
              {query.length > 0 ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.bookshelf.close}
                  onPress={() => setQuery('')}
                  style={styles.clearBtn}
                >
                  <Ionicons name="close-circle" size={18} color={theme.textSecondary} />
                </TouchableOpacity>
              ) : null}
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onClose}
              style={styles.cancelBtn}
            >
              <Text style={[styles.cancelText, { color: theme.accent }]}>{t.bookshelf.cancel}</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.metaBar, { borderBottomColor: theme.border }]}>
            <Text style={[styles.metaText, { color: theme.textSecondary }]}>
              {query.trim()
                ? t.reader.searchMatches(results.length)
                : t.reader.searchScope(chapters.length)}
            </Text>
          </View>

          <ScrollView style={styles.resultsScroll} contentContainerStyle={styles.resultsContent}>
            {query.trim() && results.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="search" size={32} color={theme.textSecondary} />
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  {t.reader.searchEmpty(query.trim())}
                </Text>
              </View>
            ) : (
              results.map((res, idx) => {
                const before = res.snippet.slice(0, res.matchStart);
                const match = res.snippet.slice(res.matchStart, res.matchStart + res.matchLength);
                const after = res.snippet.slice(res.matchStart + res.matchLength);

                return (
                  <TouchableOpacity
                    key={`${res.chapterIndex}-${res.blockIndex}-${idx}`}
                    accessibilityRole="button"
                    onPress={() => {
                      onSelectResult(res.chapterIndex, res.blockIndex);
                      onClose();
                    }}
                    style={[
                      styles.resultCard,
                      { backgroundColor: theme.background, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.resultChapter, { color: theme.accent }]} numberOfLines={1}>
                      {res.chapterTitle}
                    </Text>
                    <Text style={[styles.resultSnippet, { color: theme.text }]}>
                      {before}
                      <Text
                        style={{
                          backgroundColor: theme.highlights.amber.bg,
                          color: theme.text,
                          fontWeight: '700',
                        }}
                      >
                        {match}
                      </Text>
                      {after}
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
    height: '82%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  grabberRow: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 10,
  },
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 4,
    height: 44,
    gap: 8,
  },
  input: {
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
  cancelBtn: {
    height: 44,
    paddingHorizontal: 6,
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 17,
    fontWeight: '400',
  },
  metaBar: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metaText: {
    fontSize: 13,
  },
  resultsScroll: {
    flex: 1,
  },
  resultsContent: {
    padding: 16,
    gap: 10,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 48,
    gap: 10,
  },
  emptyText: {
    fontSize: 14,
  },
  resultCard: {
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 6,
  },
  resultChapter: {
    fontSize: 13,
    fontWeight: '600',
  },
  resultSnippet: {
    fontSize: 15,
    lineHeight: 22,
  },
});
