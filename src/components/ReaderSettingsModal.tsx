import React from 'react';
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
import { FONT_OPTIONS, READER_THEMES } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { AppLanguage, ReaderSettings, ReaderThemeId } from '../types/book';

interface ReaderSettingsModalProps {
  visible: boolean;
  settings: ReaderSettings;
  language?: AppLanguage;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onClose: () => void;
}

const THEME_ORDER: ReaderThemeId[] = ['paper', 'sepia', 'sage', 'night'];

export const ReaderSettingsModal: React.FC<ReaderSettingsModalProps> = ({
  visible,
  settings,
  language = 'zh',
  onUpdate,
  onClose,
}) => {
  const theme = READER_THEMES[settings.theme];
  const t = TRANSLATIONS[language];

  const lineHeightPresets = [
    { label: t.reader.lineCompact, value: 1.5 },
    { label: t.reader.lineNormal, value: 1.8 },
    { label: t.reader.lineRelaxed, value: 2.1 },
  ];

  const marginPresets = [
    { label: t.reader.marginWide, value: 16 },
    { label: t.reader.marginNormal, value: 20 },
    { label: t.reader.marginAiry, value: 28 },
  ];

  const brightnessPct = Math.round((settings.brightness ?? 1) * 100);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.panel, { backgroundColor: theme.elevatedSurface }]}
          onPress={() => {}}
        >
          <View style={styles.handleBar}>
            <View style={[styles.handle, { backgroundColor: theme.grabber }]} />
          </View>

          <View style={[styles.titleRow, { borderBottomColor: theme.border }]}>
            <View style={styles.navSide} />
            <Text style={[styles.panelTitle, { color: theme.text }]}>{t.reader.settingsTitle}</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={t.settings.done}
              onPress={onClose}
              style={[styles.navSide, styles.navRight]}
            >
              <Text style={[styles.doneText, { color: theme.accent }]}>{t.settings.done}</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            {/* Screen Brightness Dimmer */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.reader.brightness}
              </Text>
              <View style={[styles.stepperPill, { backgroundColor: theme.segmentTrack }]}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Decrease brightness"
                  onPress={() =>
                    onUpdate({
                      brightness: Math.max(0.45, Math.round(((settings.brightness ?? 1) - 0.1) * 100) / 100),
                    })
                  }
                  style={[styles.stepBtn, { backgroundColor: theme.segmentSelected }]}
                >
                  <Ionicons name="sunny-outline" size={16} color={theme.text} />
                </TouchableOpacity>
                <Text style={[styles.valueBadge, { color: theme.text }]}>{brightnessPct}%</Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Increase brightness"
                  onPress={() =>
                    onUpdate({
                      brightness: Math.min(1.0, Math.round(((settings.brightness ?? 1) + 0.1) * 100) / 100),
                    })
                  }
                  style={[styles.stepBtn, { backgroundColor: theme.segmentSelected }]}
                >
                  <Ionicons name="sunny" size={19} color={theme.text} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Font Size Stepper */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>{t.reader.fontSize}</Text>
              <View style={[styles.stepperPill, { backgroundColor: theme.segmentTrack }]}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="A-"
                  onPress={() => onUpdate({ fontSize: Math.max(14, settings.fontSize - 1) })}
                  style={[styles.stepBtn, { backgroundColor: theme.segmentSelected }]}
                >
                  <Text style={[styles.stepBtnText, { color: theme.text }]}>A-</Text>
                </TouchableOpacity>
                <Text style={[styles.valueBadge, { color: theme.text }]}>
                  {settings.fontSize} pt
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="A+"
                  onPress={() => onUpdate({ fontSize: Math.min(28, settings.fontSize + 1) })}
                  style={[styles.stepBtn, { backgroundColor: theme.segmentSelected }]}
                >
                  <Text style={[styles.stepBtnText, { color: theme.text }]}>A+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Font Weight & Text Align */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.reader.fontWeight}
              </Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {[
                  { id: 'regular' as const, label: t.reader.weightRegular },
                  { id: 'medium' as const, label: t.reader.weightMedium },
                ].map((opt) => {
                  const active = (settings.fontWeight ?? 'regular') === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => onUpdate({ fontWeight: opt.id })}
                      style={[
                        styles.segmentBtn,
                        active && [
                          styles.segmentBtnActive,
                          { backgroundColor: theme.segmentSelected },
                        ],
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: active ? theme.text : theme.textSecondary,
                            fontWeight: active ? '600' : '500',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Line Height Segmented Control */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>{t.reader.lineHeight}</Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {lineHeightPresets.map((preset) => {
                  const active = Math.abs(settings.lineHeight - preset.value) < 0.05;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => onUpdate({ lineHeight: preset.value })}
                      style={[
                        styles.segmentBtn,
                        active && [
                          styles.segmentBtnActive,
                          { backgroundColor: theme.segmentSelected },
                        ],
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: active ? theme.text : theme.textSecondary,
                            fontWeight: active ? '600' : '500',
                          },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Page Margin Segmented Control */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>{t.reader.margins}</Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {marginPresets.map((preset) => {
                  const active =
                    preset.value === 16
                      ? settings.horizontalPadding <= 18
                      : preset.value === 20
                      ? settings.horizontalPadding > 18 && settings.horizontalPadding < 25
                      : settings.horizontalPadding >= 25;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => onUpdate({ horizontalPadding: preset.value })}
                      style={[
                        styles.segmentBtn,
                        active && [
                          styles.segmentBtnActive,
                          { backgroundColor: theme.segmentSelected },
                        ],
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: active ? theme.text : theme.textSecondary,
                            fontWeight: active ? '600' : '500',
                          },
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Page-Turn Style (ZenReader 3-mode selector) */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>{t.reader.pageTurn}</Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {[
                  {
                    id: 'slide' as const,
                    label: language === 'en' ? 'Slide' : '左右滑动',
                  },
                  {
                    id: 'instant' as const,
                    label: language === 'en' ? 'Instant' : '无动画',
                  },
                  {
                    id: 'scroll' as const,
                    label: t.reader.scrollOption,
                  },
                ].map((mode) => {
                  const currentStyle =
                    settings.readingMode === 'scroll'
                      ? 'scroll'
                      : settings.pageTurnStyle ?? 'slide';
                  const active = currentStyle === mode.id;
                  return (
                    <TouchableOpacity
                      key={mode.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() =>
                        onUpdate({
                          readingMode: mode.id === 'scroll' ? 'scroll' : 'paged',
                          pageTurnStyle: mode.id,
                        })
                      }
                      style={[
                        styles.segmentBtn,
                        active && [
                          styles.segmentBtnActive,
                          { backgroundColor: theme.segmentSelected },
                        ],
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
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

            {/* Quick Toggles Row: Tap Left/Right to Page, First-Line Indent, Justify */}
            <View style={styles.quickToggleRow}>
              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: settings.tapToTurnPage ?? true }}
                onPress={() => onUpdate({ tapToTurnPage: !(settings.tapToTurnPage ?? true) })}
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor:
                      (settings.tapToTurnPage ?? true) ? theme.accentSoft : theme.segmentTrack,
                    borderColor:
                      (settings.tapToTurnPage ?? true) ? theme.accent : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleChipText,
                    { color: (settings.tapToTurnPage ?? true) ? theme.accent : theme.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {t.reader.tapToTurn}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: Boolean(settings.firstLineIndent) }}
                onPress={() => onUpdate({ firstLineIndent: !settings.firstLineIndent })}
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor: settings.firstLineIndent ? theme.accentSoft : theme.segmentTrack,
                    borderColor: settings.firstLineIndent ? theme.accent : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleChipText,
                    { color: settings.firstLineIndent ? theme.accent : theme.textSecondary },
                  ]}
                  numberOfLines={1}
                >
                  {t.reader.firstLineIndent}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: settings.textAlign === 'justify' }}
                onPress={() =>
                  onUpdate({ textAlign: settings.textAlign === 'justify' ? 'left' : 'justify' })
                }
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor:
                      settings.textAlign === 'justify' ? theme.accentSoft : theme.segmentTrack,
                    borderColor: settings.textAlign === 'justify' ? theme.accent : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleChipText,
                    {
                      color:
                        settings.textAlign === 'justify' ? theme.accent : theme.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {t.reader.alignJustify}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Font Family */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.reader.fontFamily}
              </Text>
              <View style={styles.fontGrid}>
                {FONT_OPTIONS.map((opt) => {
                  const active = settings.fontFamily === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      onPress={() => onUpdate({ fontFamily: opt.id })}
                      style={[
                        styles.fontChip,
                        {
                          backgroundColor: active ? theme.accentSoft : theme.segmentTrack,
                          borderColor: active ? theme.accent : 'transparent',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.fontChipLabel,
                          { color: active ? theme.accent : theme.text },
                        ]}
                      >
                        {language === 'en' ? opt.labelEn : opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Paper Themes */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.reader.paperTheme}
              </Text>
              <View style={styles.themeRow}>
                {THEME_ORDER.map((id) => {
                  const swatch = READER_THEMES[id];
                  const active = settings.theme === id;
                  const swatchName = language === 'en' ? swatch.labelEn : swatch.label;
                  return (
                    <TouchableOpacity
                      key={id}
                      accessibilityRole="radio"
                      accessibilityLabel={swatchName}
                      accessibilityState={{ selected: active }}
                      onPress={() => onUpdate({ theme: id })}
                      style={[
                        styles.themeItem,
                        {
                          backgroundColor: swatch.background,
                          borderColor: active ? theme.accent : swatch.border,
                          borderWidth: active ? 2 : 1,
                        },
                      ]}
                    >
                      <Text style={[styles.themeItemText, { color: swatch.text }]}>
                        {swatchName}
                      </Text>
                      {active ? (
                        <Ionicons name="checkmark-circle" size={16} color={swatch.accent} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.40)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  panel: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '86%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  handleBar: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 4,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
  titleRow: {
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
  panelTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  doneText: {
    fontSize: 17,
    fontWeight: '600',
  },
  body: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 13,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    minWidth: 44,
  },
  stepperPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 3,
    height: 42,
  },
  stepBtn: {
    width: 68,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  stepBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  valueBadge: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  segmentTrack: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    height: 42,
    gap: 2,
  },
  segmentBtn: {
    flex: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  segmentText: {
    fontSize: 14,
  },
  quickToggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleChip: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  toggleChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionBlock: {
    gap: 8,
  },
  fontGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  fontChip: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fontChipLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  themeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeItem: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  themeItemText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
