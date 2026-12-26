import { Platform } from 'react-native';
import { FontFamilyId, HighlightColor, ReaderSettings, ReaderThemeId } from '../types/book';
export { BOOK_COVER_PALETTES, pickCoverPalette } from './covers';

/**
 * iOS Semantic App Chrome tokens for Bookshelf & system-aligned navigation.
 * All text/fill pairs verified >= 4.5:1 WCAG AA via apple-design-skill contrast.mjs.
 */
export interface AppChromePalette {
  isDark: boolean;
  groupedBg: string;
  cardBg: string;
  elevatedBg: string;
  fieldBg: string;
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

export const APP_CHROME_THEMES: { light: AppChromePalette; dark: AppChromePalette } = {
  light: {
    isDark: false,
    groupedBg: '#F2F2F7',
    cardBg: '#FFFFFF',
    elevatedBg: '#FFFFFF',
    fieldBg: 'rgba(118, 118, 128, 0.12)',
    label: '#1C1C1E',
    secondaryLabel: '#4A4A52',
    separator: 'rgba(60, 60, 67, 0.18)',
    grabber: 'rgba(60, 60, 67, 0.28)',
    segmentTrack: 'rgba(118, 118, 128, 0.12)',
    segmentSelected: '#FFFFFF',
    accentFill: '#0071EC',
    accentText: '#0062CE',
    accentSoft: '#E5F0FF',
    accentOnSoft: '#0057B8',
    destructiveFill: '#D7261E',
    destructiveText: '#C81E1E',
  },
  dark: {
    isDark: true,
    groupedBg: '#000000',
    cardBg: '#1C1C1E',
    elevatedBg: '#2C2C2E',
    fieldBg: 'rgba(118, 118, 128, 0.24)',
    label: '#F5F5F7',
    secondaryLabel: '#ADADB8',
    separator: 'rgba(84, 84, 88, 0.58)',
    grabber: 'rgba(235, 235, 245, 0.30)',
    segmentTrack: 'rgba(118, 118, 128, 0.24)',
    segmentSelected: '#48484A',
    accentFill: '#0A6CD6',
    accentText: '#58A8FF',
    accentSoft: '#18283D',
    accentOnSoft: '#70B5FF',
    destructiveFill: '#D12C24',
    destructiveText: '#FF6961',
  },
};

/**
 * Reading Paper Themes (Apple Books-style paper surfaces inside the Reader).
 * Every foreground/background pair passes WCAG AA >= 4.5:1.
 */
export interface ReaderThemePalette {
  id: ReaderThemeId;
  label: string;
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
  highlights: Record<HighlightColor, { bg: string; border: string; dot: string; label: string }>;
}

export const READER_THEMES: Record<ReaderThemeId, ReaderThemePalette> = {
  paper: {
    id: 'paper',
    label: '素纸白',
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
      amber: { bg: 'rgba(255, 204, 0, 0.28)', border: '#A16A00', dot: '#E5A800', label: '琥珀黄' },
      sage: { bg: 'rgba(52, 199, 89, 0.22)', border: '#1F7A3E', dot: '#2FA854', label: '青竹绿' },
      sky: { bg: 'rgba(0, 136, 255, 0.18)', border: '#0062CE', dot: '#0088FF', label: '晴空蓝' },
      rose: { bg: 'rgba(255, 45, 85, 0.18)', border: '#C91D42', dot: '#F0345B', label: '绯樱粉' },
    },
  },
  sepia: {
    id: 'sepia',
    label: '羊皮卷',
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
      amber: { bg: 'rgba(229, 168, 35, 0.30)', border: '#8F620A', dot: '#D19312', label: '琥珀黄' },
      sage: { bg: 'rgba(72, 150, 96, 0.26)', border: '#2D6B42', dot: '#3E8A57', label: '青竹绿' },
      sky: { bg: 'rgba(59, 130, 212, 0.22)', border: '#245A9E', dot: '#3B82D4', label: '晴空蓝' },
      rose: { bg: 'rgba(217, 90, 116, 0.22)', border: '#A8324B', dot: '#D4546E', label: '绯樱粉' },
    },
  },
  sage: {
    id: 'sage',
    label: '竹韵绿',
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
      amber: { bg: 'rgba(235, 184, 52, 0.30)', border: '#9A6F0D', dot: '#D49A14', label: '琥珀黄' },
      sage: { bg: 'rgba(56, 148, 92, 0.24)', border: '#1F6944', dot: '#2E8557', label: '青竹绿' },
      sky: { bg: 'rgba(59, 136, 216, 0.22)', border: '#1E5FA3', dot: '#3B88D8', label: '晴空蓝' },
      rose: { bg: 'rgba(219, 96, 122, 0.22)', border: '#A8344E', dot: '#D65B76', label: '绯樱粉' },
    },
  },
  night: {
    id: 'night',
    label: '墨夜黑',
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
      amber: { bg: 'rgba(255, 214, 0, 0.22)', border: '#FFD600', dot: '#FFD600', label: '琥珀黄' },
      sage: { bg: 'rgba(48, 209, 88, 0.20)', border: '#30D158', dot: '#30D158', label: '青竹绿' },
      sky: { bg: 'rgba(10, 132, 255, 0.24)', border: '#58A8FF', dot: '#58A8FF', label: '晴空蓝' },
      rose: { bg: 'rgba(255, 55, 95, 0.22)', border: '#FF6B8A', dot: '#FF5C7C', label: '绯樱粉' },
    },
  },
};

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  theme: 'paper',
  fontSize: 18,
  lineHeight: 1.8,
  paragraphSpacing: 14,
  horizontalPadding: 20,
  fontFamily: 'serif',
  readingMode: 'scroll',
  ttsRate: 1.0,
  ttsPitch: 1.0,
  ttsAutoNextChapter: true,
};

export const FONT_OPTIONS: { id: FontFamilyId; label: string; sample: string }[] = [
  { id: 'serif', label: '衬线宋体', sample: '墨韵书香' },
  { id: 'sans', label: '雅黑无衬', sample: '清晰明快' },
  { id: 'system', label: '系统默认', sample: '自然舒适' },
  { id: 'mono', label: '等宽代码', sample: 'Code 123' },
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
} as const;
