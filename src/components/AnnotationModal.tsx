import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { READER_THEMES } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { Annotation, AppLanguage, HighlightColor, ReaderThemeId } from '../types/book';

interface AnnotationModalProps {
  visible: boolean;
  quote: string;
  existingAnnotation?: Annotation | null;
  themeId: ReaderThemeId;
  language?: AppLanguage;
  onSave: (color: HighlightColor, note: string) => void;
  onDelete?: () => void;
  onSpeakFromHere: () => void;
  onShareQuote?: (note: string) => void;
  onClose: () => void;
}

const COLORS: HighlightColor[] = ['amber', 'sage', 'sky', 'rose'];

export const AnnotationModal: React.FC<AnnotationModalProps> = ({
  visible,
  quote,
  existingAnnotation,
  themeId,
  language = 'zh',
  onSave,
  onDelete,
  onSpeakFromHere,
  onShareQuote,
  onClose,
}) => {
  const theme = READER_THEMES[themeId];
  const t = TRANSLATIONS[language];
  const [color, setColor] = useState<HighlightColor>('amber');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (visible) {
      setColor(existingAnnotation?.color ?? 'amber');
      setNote(existingAnnotation?.note ?? '');
    }
  }, [visible, existingAnnotation]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.card, { backgroundColor: theme.elevatedSurface }]}
          onPress={() => {}}
        >
          <View style={styles.grabberRow}>
            <View style={[styles.grabber, { backgroundColor: theme.grabber }]} />
          </View>

          {/* Apple HIG Sheet Nav: Leading Cancel, Center Title, Trailing Prominent Save */}
          <View style={[styles.navHeader, { borderBottomColor: theme.border }]}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={onClose}
              style={styles.navSide}
            >
              <Text style={[styles.cancelText, { color: theme.accent }]}>{t.bookshelf.cancel}</Text>
            </TouchableOpacity>
            <Text style={[styles.title, { color: theme.text }]}>
              {existingAnnotation ? t.reader.editHighlightTitle : t.reader.highlightTitle}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => {
                onSave(color, note.trim());
                onClose();
              }}
              style={[styles.navSide, styles.navRight]}
            >
              <Text style={[styles.saveNavText, { color: theme.accent }]}>{t.reader.save}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.content}>
            <View
              style={[
                styles.quotePreview,
                {
                  backgroundColor: theme.highlights[color].bg,
                  borderLeftColor: theme.highlights[color].border,
                },
              ]}
            >
              <Text style={[styles.quoteText, { color: theme.text }]} numberOfLines={4}>
                {quote}
              </Text>
            </View>

            {/* Highlight Color Selector (dot + text label for color-blind accessibility) */}
            <View style={styles.colorRow}>
              {COLORS.map((c) => {
                const info = theme.highlights[c];
                const active = color === c;
                const colorLabel = language === 'en' ? info.labelEn : info.label;
                return (
                  <TouchableOpacity
                    key={c}
                    accessibilityRole="radio"
                    accessibilityLabel={colorLabel}
                    accessibilityState={{ selected: active }}
                    onPress={() => setColor(c)}
                    style={[
                      styles.colorChip,
                      {
                        borderColor: active ? info.border : 'transparent',
                        backgroundColor: active ? info.bg : theme.segmentTrack,
                      },
                    ]}
                  >
                    <View style={[styles.colorDot, { backgroundColor: info.dot }]} />
                    <Text style={[styles.colorLabel, { color: theme.text }]}>{colorLabel}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Note Input */}
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder={t.reader.notePlaceholder}
              placeholderTextColor={theme.textSecondary}
              multiline
              numberOfLines={3}
              accessibilityLabel={t.reader.notePlaceholder}
              style={[
                styles.noteInput,
                {
                  backgroundColor: theme.background,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />

            {/* Secondary Actions */}
            <View style={styles.actionsRow}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  onClose();
                  onSpeakFromHere();
                }}
                style={[styles.secondaryBtn, { backgroundColor: theme.segmentTrack }]}
              >
                <Ionicons name="headset-outline" size={18} color={theme.text} />
                <Text style={[styles.secondaryText, { color: theme.text }]}>
                  {t.reader.speakFromHere}
                </Text>
              </TouchableOpacity>

              {onShareQuote ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => onShareQuote(note.trim())}
                  style={[styles.secondaryBtn, { backgroundColor: theme.segmentTrack }]}
                >
                  <Ionicons name="share-outline" size={18} color={theme.text} />
                  <Text style={[styles.secondaryText, { color: theme.text }]}>
                    {t.reader.shareQuote}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {existingAnnotation && onDelete ? (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={t.reader.deleteBtn}
                  onPress={() => {
                    onDelete();
                    onClose();
                  }}
                  style={[styles.deleteBtn, { backgroundColor: theme.segmentTrack }]}
                >
                  <Ionicons name="trash-outline" size={18} color={theme.destructiveText} />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  card: {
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
  navHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navSide: {
    minWidth: 56,
    height: 44,
    justifyContent: 'center',
  },
  navRight: {
    alignItems: 'flex-end',
  },
  cancelText: {
    fontSize: 17,
    fontWeight: '400',
  },
  title: {
    fontSize: 17,
    fontWeight: '600',
  },
  saveNavText: {
    fontSize: 17,
    fontWeight: '600',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    gap: 14,
  },
  quotePreview: {
    borderLeftWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  quoteText: {
    fontSize: 14,
    lineHeight: 21,
  },
  colorRow: {
    flexDirection: 'row',
    gap: 8,
  },
  colorChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  colorDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  colorLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  noteInput: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: 12,
    minHeight: 88,
    textAlignVertical: 'top',
    fontSize: 15,
    lineHeight: 22,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    borderRadius: 12,
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '600',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 12,
  },
  deleteText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
