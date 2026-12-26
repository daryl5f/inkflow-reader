import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { READER_THEMES } from '../constants/themes';
import { ReaderThemeId } from '../types/book';

interface TtsControlBarProps {
  isPlaying: boolean;
  currentBlockIndex: number;
  totalBlocks: number;
  rate: number;
  autoNextChapter: boolean;
  themeId: ReaderThemeId;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onCycleRate: () => void;
  onToggleAutoNext: () => void;
  onStop: () => void;
}

export const TtsControlBar: React.FC<TtsControlBarProps> = ({
  isPlaying,
  currentBlockIndex,
  totalBlocks,
  rate,
  autoNextChapter,
  themeId,
  onTogglePlay,
  onPrev,
  onNext,
  onCycleRate,
  onToggleAutoNext,
  onStop,
}) => {
  const theme = READER_THEMES[themeId];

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
            {isPlaying ? '正在语音朗读' : '朗读已暂停'} · 第 {currentBlockIndex + 1} /{' '}
            {Math.max(1, totalBlocks)} 段
          </Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="停止并关闭听书"
          onPress={onStop}
          style={styles.closeBtn}
        >
          <Ionicons name="close-circle" size={22} color={theme.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.controlsRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`调整语速，当前 ${rate} 倍速`}
          onPress={onCycleRate}
          style={[styles.pillBtn, { backgroundColor: theme.segmentTrack }]}
        >
          <Text style={[styles.pillText, { color: theme.text }]}>
            {rate.toFixed(2).replace(/\.00$/, '.0')}x
          </Text>
        </TouchableOpacity>

        <View style={styles.transportGroup}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="朗读上一段"
            onPress={onPrev}
            style={styles.transportBtn}
          >
            <Ionicons name="play-skip-back" size={21} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? '暂停朗读' : '继续朗读'}
            onPress={onTogglePlay}
            style={[styles.playBtn, { backgroundColor: theme.accentFill }]}
          >
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="朗读下一段"
            onPress={onNext}
            style={styles.transportBtn}
          >
            <Ionicons name="play-skip-forward" size={21} color={theme.text} />
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          accessibilityRole="switch"
          accessibilityState={{ checked: autoNextChapter }}
          accessibilityLabel="自动续读下一章"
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
            自动续章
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
  },
  pillBtn: {
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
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
