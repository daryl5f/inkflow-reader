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
import { FONT_OPTIONS, LAYOUT_PRESETS, READER_THEMES } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { AppLanguage, ReaderSettings, ReaderThemeId } from '../types/book';

interface ReaderSettingsModalProps {
  visible: boolean;
  settings: ReaderSettings;
  language?: AppLanguage;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onClose: () => void;
}

const THEME_ORDER: ReaderThemeId[] = ['paper', 'sepia', 'sage', 'night', 'oled'];

export const ReaderSettingsModal: React.FC<ReaderSettingsModalProps> = ({
  visible,
  settings,
  language = 'zh',
  onUpdate,
  onClose,
}) => {
  const theme = READER_THEMES[settings.theme] ?? READER_THEMES.paper;
  const t = TRANSLATIONS[language];

  const lineHeightPresets = [
    { label: language === 'en' ? 'Tight' : '紧凑', value: 1.5 },
    { label: language === 'en' ? 'Book' : '纸书', value: 1.65 },
    { label: language === 'en' ? 'Airy' : '舒朗', value: 1.85 },
    { label: language === 'en' ? 'Wide' : '宽松', value: 2.05 },
  ];

  const paraSpacingPresets = [
    { label: language === 'en' ? 'Compact' : '紧凑', value: 6 },
    { label: language === 'en' ? 'Standard' : '标准', value: 10 },
    { label: language === 'en' ? 'Generous' : '宽松', value: 16 },
  ];

  const marginPresets = [
    { label: language === 'en' ? 'Narrow' : '极窄', value: 12 },
    { label: language === 'en' ? 'Book' : '标准', value: 16 },
    { label: language === 'en' ? 'Wide' : '留白', value: 22 },
  ];

  const brightnessPct = Math.round((settings.brightness ?? 1) * 100);
  const activeTurnStyle =
    settings.readingMode === 'scroll' ? 'scroll' : settings.pageTurnStyle ?? 'slide';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.panel,
            {
              backgroundColor: theme.elevatedSurface,
              borderTopColor: theme.border,
            },
          ]}
          onPress={() => {}}
        >
          <View style={styles.handleBar}>
            <View style={[styles.handle, { backgroundColor: theme.grabber }]} />
          </View>

          <View style={[styles.titleRow, { borderBottomColor: theme.border }]}>
            <View style={styles.navSide} />
            <Text style={[styles.panelTitle, { color: theme.text }]}>
              {t.reader.settingsTitle}
            </Text>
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
            {/* One-Tap WeRead / Apple Books Typography Presets */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {language === 'en' ? 'Reading Presets' : '一键排版预设'}
              </Text>
              <View style={styles.presetGrid}>
                {LAYOUT_PRESETS.map((preset) => {
                  const active = settings.layoutPreset === preset.id;
                  return (
                    <TouchableOpacity
                      key={preset.id}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: active }}
                      onPress={() =>
                        onUpdate({
                          layoutPreset: preset.id,
                          fontSize: preset.fontSize,
                          lineHeight: preset.lineHeight,
                          paragraphSpacing: preset.paragraphSpacing,
                          horizontalPadding: preset.horizontalPadding,
                          firstLineIndent: preset.firstLineIndent,
                          textAlign: preset.textAlign,
                        })
                      }
                      style={[
                        styles.presetCard,
                        {
                          backgroundColor: active ? theme.accentSoft : theme.surface,
                          borderColor: active ? theme.accent : theme.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.presetTitle,
                          { color: active ? theme.accent : theme.text },
                        ]}
                        numberOfLines={1}
                      >
                        {language === 'en' ? preset.labelEn : preset.label}
                      </Text>
                      <Text
                        style={[styles.presetDesc, { color: theme.textSecondary }]}
                        numberOfLines={1}
                      >
                        {language === 'en' ? preset.descEn : preset.desc}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Paper & OLED Themes (5 calibrated swatches) */}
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
                      <Text
                        style={[styles.themeItemText, { color: swatch.text }]}
                        numberOfLines={1}
                      >
                        {swatchName}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Font Size & Brightness Quick Row */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.reader.fontSize}
              </Text>
              <View style={[styles.stepperPill, { backgroundColor: theme.segmentTrack }]}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="A-"
                  onPress={() =>
                    onUpdate({
                      fontSize: Math.max(14, settings.fontSize - 1),
                      layoutPreset: 'custom',
                    })
                  }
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
                  onPress={() =>
                    onUpdate({
                      fontSize: Math.min(28, settings.fontSize + 1),
                      layoutPreset: 'custom',
                    })
                  }
                  style={[styles.stepBtn, { backgroundColor: theme.segmentSelected }]}
                >
                  <Text style={[styles.stepBtnText, { color: theme.text }]}>A+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Brightness Dimmer */}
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
                      brightness: Math.max(
                        0.45,
                        Math.round(((settings.brightness ?? 1) - 0.1) * 100) / 100
                      ),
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
                      brightness: Math.min(
                        1.0,
                        Math.round(((settings.brightness ?? 1) + 0.1) * 100) / 100
                      ),
                    })
                  }
                  style={[styles.stepBtn, { backgroundColor: theme.segmentSelected }]}
                >
                  <Ionicons name="sunny" size={19} color={theme.text} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Page-Turn Style (ZenReader / WeRead 3-mode selector) */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.reader.pageTurn}
              </Text>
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
                    label: language === 'en' ? 'Scroll' : '上下滚动',
                  },
                ].map((opt) => {
                  const active = activeTurnStyle === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() =>
                        onUpdate({
                          readingMode: opt.id === 'scroll' ? 'scroll' : 'paged',
                          pageTurnStyle: opt.id,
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
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Line Height */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.reader.lineHeight}
              </Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {lineHeightPresets.map((preset) => {
                  const active = Math.abs(settings.lineHeight - preset.value) < 0.08;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() =>
                        onUpdate({ lineHeight: preset.value, layoutPreset: 'custom' })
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
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Paragraph Spacing */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {language === 'en' ? 'Para Gap' : '段间距'}
              </Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {paraSpacingPresets.map((preset) => {
                  const active = Math.abs(settings.paragraphSpacing - preset.value) <= 2;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() =>
                        onUpdate({ paragraphSpacing: preset.value, layoutPreset: 'custom' })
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
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Page Margins */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>
                {t.reader.margins}
              </Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {marginPresets.map((preset) => {
                  const active =
                    preset.value === 12
                      ? settings.horizontalPadding <= 14
                      : preset.value === 16
                      ? settings.horizontalPadding > 14 && settings.horizontalPadding <= 19
                      : settings.horizontalPadding > 19;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() =>
                        onUpdate({ horizontalPadding: preset.value, layoutPreset: 'custom' })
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
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Quick Typography Toggles */}
            <View style={styles.quickToggleRow}>
              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: Boolean(settings.firstLineIndent) }}
                onPress={() =>
                  onUpdate({
                    firstLineIndent: !settings.firstLineIndent,
                    layoutPreset: 'custom',
                  })
                }
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor: settings.firstLineIndent ? theme.accentSoft : theme.surface,
                    borderColor: settings.firstLineIndent ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleChipText,
                    { color: settings.firstLineIndent ? theme.accent : theme.text },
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
                  onUpdate({
                    textAlign: settings.textAlign === 'justify' ? 'left' : 'justify',
                    layoutPreset: 'custom',
                  })
                }
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor:
                      settings.textAlign === 'justify' ? theme.accentSoft : theme.surface,
                    borderColor:
                      settings.textAlign === 'justify' ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleChipText,
                    { color: settings.textAlign === 'justify' ? theme.accent : theme.text },
                  ]}
                  numberOfLines={1}
                >
                  {t.reader.alignJustify}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: settings.fontWeight === 'medium' }}
                onPress={() =>
                  onUpdate({
                    fontWeight: settings.fontWeight === 'medium' ? 'regular' : 'medium',
                  })
                }
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor:
                      settings.fontWeight === 'medium' ? theme.accentSoft : theme.surface,
                    borderColor:
                      settings.fontWeight === 'medium' ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleChipText,
                    { color: settings.fontWeight === 'medium' ? theme.accent : theme.text },
                  ]}
                  numberOfLines={1}
                >
                  {t.reader.weightMedium}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="switch"
                accessibilityState={{ checked: settings.tapToTurnPage ?? true }}
                onPress={() => onUpdate({ tapToTurnPage: !(settings.tapToTurnPage ?? true) })}
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor:
                      (settings.tapToTurnPage ?? true) ? theme.accentSoft : theme.surface,
                    borderColor:
                      (settings.tapToTurnPage ?? true) ? theme.accent : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.toggleChipText,
                    { color: (settings.tapToTurnPage ?? true) ? theme.accent : theme.text },
                  ]}
                  numberOfLines={1}
                >
                  {language === 'en' ? 'Tap Page' : '点击翻页'}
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
                          backgroundColor: active ? theme.accentSoft : theme.surface,
                          borderColor: active ? theme.accent : theme.border,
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
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.16)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  panel: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '62%',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 16,
  },
  handleBar: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 2,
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
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navSide: {
    minWidth: 56,
    height: 40,
    justifyContent: 'center',
  },
  navRight: {
    alignItems: 'flex-end',
  },
  panelTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  doneText: {
    fontSize: 16,
    fontWeight: '600',
  },
  body: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 12,
  },
  sectionBlock: {
    gap: 7,
  },
  presetGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  presetCard: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  presetTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  presetDesc: {
    fontSize: 10,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    minWidth: 46,
  },
  stepperPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    padding: 3,
    height: 40,
  },
  stepBtn: {
    width: 66,
    height: 34,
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
    fontSize: 14,
    fontWeight: '600',
  },
  valueBadge: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  segmentTrack: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    height: 40,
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
    fontSize: 13,
  },
  quickToggleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  toggleChip: {
    flex: 1,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  toggleChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  fontGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  fontChip: {
    flex: 1,
    height: 40,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fontChipLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  themeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  themeItem: {
    flex: 1,
    height: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  themeItemText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
