import { Platform } from 'react-native';
import {
  AccentColorId,
  AppPreferences,
  FontFamilyId,
  HighlightColor,
  ReaderSettings,
  ReaderThemeId,
} from '../types/book';
export { BOOK_COVER_PALETTES, pickCoverPalette } from './covers';

export interface AccentColorTokens {
  id: AccentColorId;
  lightFill: string;
  lightText: string;
  lightSoft: string;
  lightOnSoft: string;
  darkFill: string;
  darkText: string;
  darkSoft: string;
  darkOnSoft: string;
}

/**
 * 5 curated Accent Color Themes — every foreground/background pair verified >= 4.5:1 WCAG AA
 * via dickwu/apple-design-skill contrast.mjs in both Light and Dark Mode.
 */
export const ACCENT_PRESETS: Record<AccentColorId, AccentColorTokens> = {
  blue: {
    id: 'blue',
    lightFill: '#0071EC',
    lightText: '#0062CE',
    lightSoft: '#E5F0FF',
    lightOnSoft: '#0057B8',
    darkFill: '#0A6CD6',
    darkText: '#58A8FF',
    darkSoft: '#16283E',
    darkOnSoft: '#78BAFF',
  },
  amber: {
    id: 'amber',
    lightFill: '#A45318',
    lightText: '#8F4612',
    lightSoft: '#F8EBE0',
    lightOnSoft: '#7D3C0E',
    darkFill: '#B05A1A',
    darkText: '#F4A261',
    darkSoft: '#352214',
    darkOnSoft: '#F6B57E',
  },
  forest: {
    id: 'forest',
    lightFill: '#1E7249',
    lightText: '#18613D',
    lightSoft: '#E3F2EA',
    lightOnSoft: '#145233',
    darkFill: '#207A4E',
    darkText: '#56C78E',
    darkSoft: '#152E22',
    darkOnSoft: '#73D6A4',
  },
  indigo: {
    id: 'indigo',
    lightFill: '#5244D8',
    lightText: '#4638C2',
    lightSoft: '#ECEAFE',
    lightOnSoft: '#3A2DA8',
    darkFill: '#5A4CE0',
    darkText: '#9B93FF',
    darkSoft: '#221E42',
    darkOnSoft: '#B1AAFF',
  },
  crimson: {
    id: 'crimson',
    lightFill: '#BE2B3E',
    lightText: '#A82233',
    lightSoft: '#FCE8EB',
    lightOnSoft: '#911B2A',
    darkFill: '#C42E42',
    darkText: '#FF7588',
    darkSoft: '#3A1A20',
    darkOnSoft: '#FF92A1',
  },
};

export const ACCENT_ORDER: AccentColorId[] = ['blue', 'amber', 'forest', 'indigo', 'crimson'];

export const DEFAULT_APP_PREFERENCES: AppPreferences = {
  language: 'zh',
  appearance: 'system',
  accentColor: 'amber',
  dailyGoalMinutes: 30,
};

export interface AppChromePalette {
  isDark: boolean;
  groupedBg: string;
  cardBg: string;
  elevatedBg: string;
  fieldBg: string;
  tabBarBg: string;
  shelfLedge: string;
  label: string;
  secondaryLabel: string;
  separator: string;
  grabber: string;
  segmentTrack: string;
  segmentSelected: string;
  accentFill: string;
  accentText: string;
  accentSoft: string;
  accentOnSoft: string;
  destructiveFill: string;
  destructiveText: string;
}

export function getAppChrome(isDark: boolean, accentId: AccentColorId): AppChromePalette {
  const accent = ACCENT_PRESETS[accentId] ?? ACCENT_PRESETS.blue;
  if (isDark) {
    return {
      isDark: true,
      groupedBg: '#0B0B0E',
      cardBg: '#18181C',
      elevatedBg: '#242429',
      fieldBg: 'rgba(118, 118, 128, 0.24)',
      tabBarBg: 'rgba(24, 24, 28, 0.96)',
      shelfLedge: '#222228',
      label: '#F5F5F7',
      secondaryLabel: '#ADADB8',
      separator: 'rgba(84, 84, 88, 0.52)',
      grabber: 'rgba(235, 235, 245, 0.30)',
      segmentTrack: 'rgba(118, 118, 128, 0.24)',
      segmentSelected: '#44444A',
      accentFill: accent.darkFill,
      accentText: accent.darkText,
      accentSoft: accent.darkSoft,
      accentOnSoft: accent.darkOnSoft,
      destructiveFill: '#D12C24',
      destructiveText: '#FF6961',
    };
  }

  return {
    isDark: false,
    groupedBg: '#F4F3EF',
    cardBg: '#FFFFFF',
    elevatedBg: '#FFFFFF',
    fieldBg: 'rgba(118, 118, 128, 0.11)',
    tabBarBg: 'rgba(255, 255, 255, 0.96)',
    shelfLedge: '#EAE6DD',
    label: '#1C1C1E',
    secondaryLabel: '#4A4A52',
    separator: 'rgba(60, 60, 67, 0.16)',
    grabber: 'rgba(60, 60, 67, 0.28)',
    segmentTrack: 'rgba(118, 118, 128, 0.12)',
    segmentSelected: '#FFFFFF',
    accentFill: accent.lightFill,
    accentText: accent.lightText,
    accentSoft: accent.lightSoft,
    accentOnSoft: accent.lightOnSoft,
    destructiveFill: '#D7261E',
    destructiveText: '#C81E1E',
  };
}

export interface ReaderThemePalette {
  id: ReaderThemeId;
  label: string;
  labelEn: string;
  isDark: boolean;
  background: string;
  surface: string;
  elevatedSurface: string;
  surfaceMuted: string;
  text: string;
  textSecondary: string;
  border: string;
  grabber: string;
  segmentTrack: string;
  segmentSelected: string;
  accent: string;
  accentFill: string;
  accentSoft: string;
  destructiveFill: string;
  destructiveText: string;
  codeBg: string;
  ttsActiveBg: string;
  highlights: Record<HighlightColor, { bg: string; border: string; dot: string; label: string; labelEn: string }>;
}

export const READER_THEMES: Record<ReaderThemeId, ReaderThemePalette> = {
  paper: {
    id: 'paper',
    label: '素纸白',
    labelEn: 'Paper',
    isDark: false,
    background: '#FFFFFF',
    surface: '#F7F7FA',
    elevatedSurface: '#FFFFFF',
    surfaceMuted: '#ECECF1',
    text: '#1C1C1E',
    textSecondary: '#54545C',
    border: 'rgba(60, 60, 67, 0.16)',
    grabber: 'rgba(60, 60, 67, 0.28)',
    segmentTrack: 'rgba(118, 118, 128, 0.12)',
    segmentSelected: '#FFFFFF',
    accent: '#0062CE',
    accentFill: '#0071EC',
    accentSoft: '#E5F0FF',
    destructiveFill: '#D7261E',
    destructiveText: '#C81E1E',
    codeBg: '#F2F2F7',
    ttsActiveBg: 'rgba(0, 113, 236, 0.12)',
    highlights: {
      amber: { bg: 'rgba(255, 204, 0, 0.28)', border: '#A16A00', dot: '#E5A800', label: '琥珀黄', labelEn: 'Amber' },
      sage: { bg: 'rgba(52, 199, 89, 0.22)', border: '#1F7A3E', dot: '#2FA854', label: '青竹绿', labelEn: 'Sage' },
      sky: { bg: 'rgba(0, 136, 255, 0.18)', border: '#0062CE', dot: '#0088FF', label: '晴空蓝', labelEn: 'Sky' },
      rose: { bg: 'rgba(255, 45, 85, 0.18)', border: '#C91D42', dot: '#F0345B', label: '绯樱粉', labelEn: 'Rose' },
    },
  },
  sepia: {
    id: 'sepia',
    label: '羊皮卷',
    labelEn: 'Sepia',
    isDark: false,
    background: '#F5EFE0',
    surface: '#EFE7D4',
    elevatedSurface: '#FAF5E8',
    surfaceMuted: '#E4DAC3',
    text: '#36291A',
    textSecondary: '#65533E',
    border: 'rgba(101, 83, 62, 0.22)',
    grabber: 'rgba(101, 83, 62, 0.32)',
    segmentTrack: 'rgba(101, 83, 62, 0.14)',
    segmentSelected: '#FAF5E8',
    accent: '#8A4423',
    accentFill: '#8A4423',
    accentSoft: '#E9D9C5',
    destructiveFill: '#C42820',
    destructiveText: '#B4201A',
    codeBg: '#EAE0CA',
    ttsActiveBg: 'rgba(138, 68, 35, 0.14)',
    highlights: {
      amber: { bg: 'rgba(229, 168, 35, 0.30)', border: '#8F620A', dot: '#D19312', label: '琥珀黄', labelEn: 'Amber' },
      sage: { bg: 'rgba(72, 150, 96, 0.26)', border: '#2D6B42', dot: '#3E8A57', label: '青竹绿', labelEn: 'Sage' },
      sky: { bg: 'rgba(59, 130, 212, 0.22)', border: '#245A9E', dot: '#3B82D4', label: '晴空蓝', labelEn: 'Sky' },
      rose: { bg: 'rgba(217, 90, 116, 0.22)', border: '#A8324B', dot: '#D4546E', label: '绯樱粉', labelEn: 'Rose' },
    },
  },
  sage: {
    id: 'sage',
    label: '竹韵绿',
    labelEn: 'Sage',
    isDark: false,
    background: '#E8F1E7',
    surface: '#DFEBDD',
    elevatedSurface: '#F1F7F0',
    surfaceMuted: '#D2E2D0',
    text: '#1B2E20',
    textSecondary: '#435D4A',
    border: 'rgba(43, 92, 58, 0.20)',
    grabber: 'rgba(43, 92, 58, 0.30)',
    segmentTrack: 'rgba(43, 92, 58, 0.13)',
    segmentSelected: '#F1F7F0',
    accent: '#1F6944',
    accentFill: '#1F6944',
    accentSoft: '#CEE4D6',
    destructiveFill: '#C42820',
    destructiveText: '#B4201A',
    codeBg: '#D8E7D6',
    ttsActiveBg: 'rgba(31, 105, 68, 0.15)',
    highlights: {
      amber: { bg: 'rgba(235, 184, 52, 0.30)', border: '#9A6F0D', dot: '#D49A14', label: '琥珀黄', labelEn: 'Amber' },
      sage: { bg: 'rgba(56, 148, 92, 0.24)', border: '#1F6944', dot: '#2E8557', label: '青竹绿', labelEn: 'Sage' },
      sky: { bg: 'rgba(59, 136, 216, 0.22)', border: '#1E5FA3', dot: '#3B88D8', label: '晴空蓝', labelEn: 'Sky' },
      rose: { bg: 'rgba(219, 96, 122, 0.22)', border: '#A8344E', dot: '#D65B76', label: '绯樱粉', labelEn: 'Rose' },
    },
  },
  night: {
    id: 'night',
    label: '墨夜黑',
    labelEn: 'Night',
    isDark: true,
    background: '#111214',
    surface: '#1C1C1E',
    elevatedSurface: '#2C2C2E',
    surfaceMuted: '#2C2C2E',
    text: '#E5E5EA',
    textSecondary: '#9E9EA8',
    border: 'rgba(84, 84, 88, 0.58)',
    grabber: 'rgba(235, 235, 245, 0.30)',
    segmentTrack: 'rgba(118, 118, 128, 0.24)',
    segmentSelected: '#48484A',
    accent: '#58A8FF',
    accentFill: '#0A6CD6',
    accentSoft: '#18283D',
    destructiveFill: '#D12C24',
    destructiveText: '#FF6961',
    codeBg: '#1C1C1E',
    ttsActiveBg: 'rgba(88, 168, 255, 0.20)',
    highlights: {
      amber: { bg: 'rgba(255, 214, 0, 0.22)', border: '#FFD600', dot: '#FFD600', label: '琥珀黄', labelEn: 'Amber' },
      sage: { bg: 'rgba(48, 209, 88, 0.20)', border: '#30D158', dot: '#30D158', label: '青竹绿', labelEn: 'Sage' },
      sky: { bg: 'rgba(10, 132, 255, 0.24)', border: '#58A8FF', dot: '#58A8FF', label: '晴空蓝', labelEn: 'Sky' },
      rose: { bg: 'rgba(255, 55, 95, 0.22)', border: '#FF6B8A', dot: '#FF5C7C', label: '绯樱粉', labelEn: 'Rose' },
    },
  },
  oled: {
    id: 'oled',
    label: '深夜纯黑',
    labelEn: 'OLED',
    isDark: true,
    background: '#000000',
    surface: '#111115',
    surfaceMuted: '#1A1A20',
    elevatedSurface: '#18181E',
    text: '#C8C8D0',
    textSecondary: '#888894',
    accent: '#58A8FF',
    accentFill: '#0A6EE8',
    accentSoft: 'rgba(88, 168, 255, 0.20)',
    destructiveFill: '#D12C24',
    destructiveText: '#FF6961',
    border: 'rgba(84, 84, 88, 0.45)',
    grabber: 'rgba(235, 235, 245, 0.28)',
    segmentTrack: 'rgba(118, 118, 128, 0.22)',
    segmentSelected: '#32323A',
    codeBg: '#121216',
    ttsActiveBg: 'rgba(88, 168, 255, 0.18)',
    highlights: {
      amber: { bg: 'rgba(255, 214, 0, 0.18)', border: '#E6C200', dot: '#E6C200', label: '琥珀黄', labelEn: 'Amber' },
      sage: { bg: 'rgba(48, 209, 88, 0.18)', border: '#30D158', dot: '#30D158', label: '青竹绿', labelEn: 'Sage' },
      sky: { bg: 'rgba(10, 132, 255, 0.22)', border: '#58A8FF', dot: '#58A8FF', label: '晴空蓝', labelEn: 'Sky' },
      rose: { bg: 'rgba(255, 55, 95, 0.20)', border: '#FF6B8A', dot: '#FF5C7C', label: '绯樱粉', labelEn: 'Rose' },
    },
  },
};

export interface LayoutPresetConfig {
  id: 'compact' | 'book' | 'relaxed' | 'large';
  label: string;
  labelEn: string;
  desc: string;
  descEn: string;
  fontSize: number;
  lineHeight: number;
  paragraphSpacing: number;
  horizontalPadding: number;
  firstLineIndent: boolean;
  textAlign: 'left' | 'justify';
}

export const LAYOUT_PRESETS: LayoutPresetConfig[] = [
  {
    id: 'compact',
    label: '紧凑满屏',
    labelEn: 'Compact',
    desc: '一屏更多字',
    descEn: 'Max density',
    fontSize: 17,
    lineHeight: 1.5,
    paragraphSpacing: 6,
    horizontalPadding: 14,
    firstLineIndent: true,
    textAlign: 'justify',
  },
  {
    id: 'book',
    label: '经典纸书',
    labelEn: 'Paperback',
    desc: '黄金阅读比',
    descEn: 'Balanced',
    fontSize: 18,
    lineHeight: 1.65,
    paragraphSpacing: 10,
    horizontalPadding: 16,
    firstLineIndent: true,
    textAlign: 'justify',
  },
  {
    id: 'relaxed',
    label: '舒朗留白',
    labelEn: 'Airy',
    desc: '宽松不费眼',
    descEn: 'Relaxed',
    fontSize: 19,
    lineHeight: 1.85,
    paragraphSpacing: 14,
    horizontalPadding: 20,
    firstLineIndent: false,
    textAlign: 'justify',
  },
  {
    id: 'large',
    label: '大字护眼',
    labelEn: 'Large',
    desc: '清晰大字号',
    descEn: 'Easy read',
    fontSize: 22,
    lineHeight: 1.72,
    paragraphSpacing: 12,
    horizontalPadding: 16,
    firstLineIndent: true,
    textAlign: 'justify',
  },
];

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  theme: 'paper',
  fontSize: 18,
  lineHeight: 1.65,
  paragraphSpacing: 10,
  horizontalPadding: 16,
  fontFamily: 'serif',
  readingMode: 'paged',
  pageTurnStyle: 'slide',
  layoutPreset: 'book',
  brightness: 1.0,
  fontWeight: 'regular',
  firstLineIndent: true,
  textAlign: 'justify',
  tapToTurnPage: true,
  ttsRate: 1.0,
  ttsPitch: 1.0,
  ttsAutoNextChapter: true,
};

export const FONT_OPTIONS: { id: FontFamilyId; label: string; labelEn: string }[] = [
  { id: 'serif', label: '衬线宋体', labelEn: 'Serif' },
  { id: 'sans', label: '雅黑无衬', labelEn: 'Sans' },
  { id: 'system', label: '系统默认', labelEn: 'System' },
  { id: 'mono', label: '等宽代码', labelEn: 'Mono' },
];

export function resolveFontFamily(fontFamily: FontFamilyId): string | undefined {
  if (fontFamily === 'system') return undefined;
  if (fontFamily === 'serif') {
    return Platform.select({
      ios: 'Georgia',
      android: 'serif',
      web: '"New York", "Noto Serif SC", "Songti SC", Georgia, serif',
    });
  }
  if (fontFamily === 'sans') {
    return Platform.select({
      ios: 'System',
      android: 'sans-serif',
      web: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Noto Sans SC", sans-serif',
    });
  }
  return Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    web: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  });
}

export const FORMAT_META = {
  txt: { label: 'TXT', color: '#1F4E79', bg: '#E6F0FA' },
  epub: { label: 'EPUB', color: '#7D3C1D', bg: '#F7EAE3' },
  pdf: { label: 'PDF', color: '#991B26', bg: '#FBE7E9' },
  md: { label: 'MD', color: '#1D5E3C', bg: '#E4F3EB' },
  docx: { label: 'DOCX', color: '#1D4682', bg: '#E5EEFA' },
  mobi: { label: 'MOBI', color: '#7A4A0B', bg: '#FAF0DC' },
  fb2: { label: 'FB2', color: '#533483', bg: '#EFE9FA' },
  html: { label: 'HTML', color: '#8C3B16', bg: '#F9EAE2' },
  rtf: { label: 'RTF', color: '#395163', bg: '#E8EEF2' },
  cbz: { label: 'CBZ', color: '#8B2654', bg: '#FAE6F0' },
} as const;
