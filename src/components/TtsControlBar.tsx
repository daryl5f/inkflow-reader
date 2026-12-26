import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { READER_THEMES } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { AppLanguage, ReaderThemeId } from '../types/book';

interface TtsControlBarProps {
  isPlaying: boolean;
  currentBlockIndex: number;
  totalBlocks: number;
  rate: number;
  autoNextChapter: boolean;
  sleepTimerMinutes: number | null;
  themeId: ReaderThemeId;
  language?: AppLanguage;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onCycleRate: () => void;
  onCycleSleepTimer: () => void;
  onToggleAutoNext: () => void;
  onStop: () => void;
}

export const TtsControlBar: React.FC<TtsControlBarProps> = ({
  isPlaying,
  currentBlockIndex,
  totalBlocks,
  rate,
  autoNextChapter,
  sleepTimerMinutes,
  themeId,
  language = 'zh',
  onTogglePlay,
  onPrev,
  onNext,
  onCycleRate,
  onCycleSleepTimer,
  onToggleAutoNext,
  onStop,
}) => {
  const theme = READER_THEMES[themeId];
  const t = TRANSLATIONS[language];

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.elevatedSurface,
          borderColor: theme.border,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.statusWrap}>
          <Ionicons
            name={isPlaying ? 'volume-high' : 'pause-circle-outline'}
            size={17}
            color={theme.accent}
          />
          <Text style={[styles.statusText, { color: theme.text }]} numberOfLines={1}>
            {isPlaying ? t.reader.ttsPlaying : t.reader.ttsPaused} ·{' '}
            {t.reader.ttsSegment(currentBlockIndex + 1, Math.max(1, totalBlocks))}
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={t.bookshelf.close}
          onPress={onStop}
          style={styles.closeBtn}
        >
          <Ionicons name="close-circle" size={22} color={theme.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.controlsRow}>
        <View style={styles.leftPills}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`${rate}x`}
            onPress={onCycleRate}
            style={[styles.pillBtn, { backgroundColor: theme.segmentTrack }]}
          >
            <Text style={[styles.pillText, { color: theme.text }]}>
              {rate.toFixed(2).replace(/\.00$/, '.0')}x
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              sleepTimerMinutes ? t.reader.sleepTimerMins(sleepTimerMinutes) : t.reader.sleepTimerOff
            }
            onPress={onCycleSleepTimer}
            style={[
              styles.pillBtn,
              {
                backgroundColor: sleepTimerMinutes ? theme.accentSoft : theme.segmentTrack,
              },
            ]}
          >
            <Text
              style={[
                styles.pillText,
                { color: sleepTimerMinutes ? theme.accent : theme.textSecondary },
              ]}
            >
              {sleepTimerMinutes ? t.reader.sleepTimerMins(sleepTimerMinutes) : t.reader.sleepTimerOff}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.transportGroup}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t.reader.prevPage}
            onPress={onPrev}
            style={styles.transportBtn}
          >
            <Ionicons name="play-skip-back" size={20} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? t.reader.ttsPaused : t.reader.ttsPlaying}
            onPress={onTogglePlay}
            style={[styles.playBtn, { backgroundColor: theme.accentFill }]}
          >
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={21} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t.reader.nextPage}
            onPress={onNext}
            style={styles.transportBtn}
          >
            <Ionicons name="play-skip-forward" size={20} color={theme.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          accessibilityRole="switch"
          accessibilityState={{ checked: autoNextChapter }}
          accessibilityLabel={t.reader.autoNextChapter}
          onPress={onToggleAutoNext}
          style={[
            styles.pillBtn,
            {
              backgroundColor: autoNextChapter ? theme.accentSoft : theme.segmentTrack,
            },
          ]}
        >
          <Text
            style={[
              styles.pillText,
              { color: autoNextChapter ? theme.accent : theme.textSecondary },
            ]}
          >
            {t.reader.autoNextChapter}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    marginHorizontal: 14,
    marginBottom: 10,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
    elevation: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  closeBtn: {
    width: 44,
    height: 36,
    marginRight: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  leftPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillBtn: {
    paddingHorizontal: 9,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  transportGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  transportBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
