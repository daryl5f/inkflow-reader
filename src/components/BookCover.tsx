import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { FORMAT_META, resolveFontFamily } from '../constants/themes';
import { Book } from '../types/book';

interface BookCoverProps {
  book: Book;
  width?: number;
  height?: number;
  compact?: boolean;
  progressPercent?: number;
}

export const BookCover: React.FC<BookCoverProps> = ({
  book,
  width = 112,
  height = 158,
  compact = false,
  progressPercent = 0,
}) => {
  const formatMeta = FORMAT_META[book.format];
  const serifFont = resolveFontFamily('serif');

  return (
    <View
      style={[
        styles.container,
        {
          width,
          height,
          backgroundColor: book.coverColor,
        },
      ]}
    >
      {book.coverImageUri ? (
        <Image source={{ uri: book.coverImageUri }} style={styles.coverImage} resizeMode="cover" />
      ) : (
        <View style={[styles.editorialCover, compact && styles.editorialCoverCompact]}>
          {/* Realistic book spine depth & highlight */}
          <View style={styles.spine} />
          <View style={styles.spineHighlight} />
          {/* Delicate inner frame reminiscent of classic clothbound editions */}
          <View style={[styles.innerFrame, { borderColor: book.coverAccent }]}>
            <View style={[styles.topBand, { backgroundColor: book.coverAccent }]} />
            <View style={styles.textArea}>
              <Text
                numberOfLines={compact ? 2 : 3}
                style={[
                  styles.title,
                  {
                    color: '#FAF7F0',
                    fontFamily: serifFont,
                    fontSize: compact ? 12 : 15,
                    lineHeight: compact ? 16 : 21,
                  },
                ]}
              >
                {book.title}
              </Text>
              {!compact ? (
                <Text numberOfLines={1} style={[styles.author, { color: book.coverAccent }]}>
                  {book.author}
                </Text>
              ) : null}
            </View>
            <View style={styles.bottomRow}>
              <View style={[styles.bottomLine, { backgroundColor: book.coverAccent }]} />
            </View>
          </View>
        </View>
      )}

      {/* Subtle reading ribbon for books in progress */}
      {progressPercent > 0 && !compact ? (
        <View style={[styles.ribbon, { backgroundColor: book.coverAccent }]} />
      ) : null}

      <View style={[styles.formatPill, { backgroundColor: formatMeta.bg }]}>
        <Text style={[styles.formatText, { color: formatMeta.color }]}>{formatMeta.label}</Text>
      </View>

      {/* Bottom progress hairline inside cover */}
      {progressPercent > 0 ? (
        <View style={styles.progressRail}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.min(100, Math.max(6, progressPercent))}%`,
                backgroundColor: book.coverAccent,
              },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 11,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#141210',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 6,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  editorialCover: {
    flex: 1,
    paddingLeft: 13,
    paddingRight: 8,
    paddingVertical: 9,
  },
  editorialCoverCompact: {
    paddingLeft: 11,
    paddingRight: 6,
    paddingVertical: 7,
  },
  spine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 9,
    backgroundColor: 'rgba(0, 0, 0, 0.28)',
  },
  spineHighlight: {
    position: 'absolute',
    left: 9,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
  },
  innerFrame: {
    flex: 1,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 5,
    paddingHorizontal: 8,
    paddingVertical: 9,
    justifyContent: 'space-between',
  },
  topBand: {
    width: 20,
    height: 2.5,
    borderRadius: 2,
    opacity: 0.88,
  },
  textArea: {
    flex: 1,
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  title: {
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  author: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.92,
  },
  bottomRow: {
    alignItems: 'flex-start',
  },
  bottomLine: {
    width: '42%',
    height: 1.5,
    opacity: 0.45,
    borderRadius: 1,
  },
  ribbon: {
    position: 'absolute',
    top: 0,
    left: 18,
    width: 6,
    height: 16,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    opacity: 0.9,
  },
  formatPill: {
    position: 'absolute',
    right: 6,
    top: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  formatText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  progressRail: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 3.5,
    backgroundColor: 'rgba(0,0,0,0.30)',
  },
  progressFill: {
    height: '100%',
  },
});
