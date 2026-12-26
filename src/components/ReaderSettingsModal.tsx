import React from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FONT_OPTIONS, READER_THEMES } from '../constants/themes';
import { ReaderSettings, ReaderThemeId } from '../types/book';

interface ReaderSettingsModalProps {
  visible: boolean;
  settings: ReaderSettings;
  onUpdate: (patch: Partial<ReaderSettings>) => void;
  onClose: () => void;
}

const THEME_ORDER: ReaderThemeId[] = ['paper', 'sepia', 'sage', 'night'];

const LINE_HEIGHT_PRESETS = [
  { label: '紧凑', value: 1.5 },
  { label: '适中', value: 1.8 },
  { label: '舒展', value: 2.1 },
];

const MARGIN_PRESETS = [
  { label: '宽幅', value: 16 },
  { label: '标准', value: 20 },
  { label: '留白', value: 28 },
];

export const ReaderSettingsModal: React.FC<ReaderSettingsModalProps> = ({
  visible,
  settings,
  onUpdate,
  onClose,
}) => {
  const theme = READER_THEMES[settings.theme];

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

          {/* Apple HIG Sheet Top Bar */}
          <View style={[styles.titleRow, { borderBottomColor: theme.border }]}>
            <View style={styles.navSide} />
            <Text style={[styles.panelTitle, { color: theme.text }]}>排版与主题</Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="完成排版设置"
              onPress={onClose}
              style={[styles.navSide, styles.navRight]}
            >
              <Text style={[styles.doneText, { color: theme.accent }]}>完成</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.body}>
            {/* Font Size Stepper */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>字号</Text>
              <View style={[styles.stepperPill, { backgroundColor: theme.segmentTrack }]}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="减小字号"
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
                  accessibilityLabel="增大字号"
                  onPress={() => onUpdate({ fontSize: Math.min(28, settings.fontSize + 1) })}
                  style={[styles.stepBtn, { backgroundColor: theme.segmentSelected }]}
                >
                  <Text style={[styles.stepBtnText, { color: theme.text }]}>A+</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Line Height Segmented Control */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>行距</Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {LINE_HEIGHT_PRESETS.map((preset) => {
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
              <Text style={[styles.label, { color: theme.textSecondary }]}>边距</Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {MARGIN_PRESETS.map((preset) => {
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

            {/* Reading Mode Segmented Control */}
            <View style={styles.row}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>翻页</Text>
              <View style={[styles.segmentTrack, { backgroundColor: theme.segmentTrack }]}>
                {[
                  { id: 'scroll' as const, label: '上下滚动' },
                  { id: 'paged' as const, label: '左右翻页' },
                ].map((mode) => {
                  const active = settings.readingMode === mode.id;
                  return (
                    <TouchableOpacity
                      key={mode.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: active }}
                      onPress={() => onUpdate({ readingMode: mode.id })}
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

            {/* Font Family */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>字体</Text>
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
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Paper Themes */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>纸张主题</Text>
              <View style={styles.themeRow}>
                {THEME_ORDER.map((id) => {
                  const swatch = READER_THEMES[id];
                  const active = settings.theme === id;
                  return (
                    <TouchableOpacity
                      key={id}
                      accessibilityRole="radio"
                      accessibilityLabel={`${swatch.label}主题`}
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
                        {swatch.label}
                      </Text>
                      {active ? (
                        <Ionicons name="checkmark-circle" size={16} color={swatch.accent} />
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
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
    backgroundColor: 'rgba(0,0,0,0.40)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  panel: {
    width: '100%',
    maxWidth: 560,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingBottom: 28,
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
    paddingTop: 16,
    gap: 14,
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
    height: 44,
  },
  stepBtn: {
    width: 72,
    height: 38,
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
    height: 44,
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
  sectionBlock: {
    gap: 8,
  },
  fontGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  fontChip: {
    flex: 1,
    height: 44,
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
    height: 50,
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
