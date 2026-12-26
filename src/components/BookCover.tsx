import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { FORMAT_META } from '../constants/themes';
import { Book } from '../types/book';

interface BookCoverProps {
  book: Book;
  width?: number;
  height?: number;
  compact?: boolean;
}

export const BookCover: React.FC<BookCoverProps> = ({
  book,
  width = 104,
  height = 144,
  compact = false,
}) => {
  const formatMeta = FORMAT_META[book.format];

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
        <View style={styles.editorialCover}>
          {/* Realistic spine crease and subtle top highlight */}
          <View style={styles.spine} />
          <View style={styles.spineHighlight} />
          <View style={[styles.topBand, { backgroundColor: book.coverAccent }]} />
          <View style={styles.textArea}>
            <Text
              numberOfLines={compact ? 2 : 3}
              style={[
                styles.title,
                {
                  color: '#FAF7F2',
                  fontSize: compact ? 12 : 14,
                  lineHeight: compact ? 16 : 19,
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
          <View style={[styles.bottomRule, { borderColor: book.coverAccent }]} />
        </View>
      )}

      <View style={[styles.formatPill, { backgroundColor: formatMeta.bg }]}>
        <Text style={[styles.formatText, { color: formatMeta.color }]}>{formatMeta.label}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  editorialCover: {
    flex: 1,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  spine: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.26)',
  },
  spineHighlight: {
    position: 'absolute',
    left: 8,
    top: 0,
    bottom: 0,
    width: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  topBand: {
    width: 22,
    height: 3,
    borderRadius: 1.5,
    opacity: 0.9,
  },
  textArea: {
    flex: 1,
    justifyContent: 'center',
    gap: 5,
  },
  title: {
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  author: {
    fontSize: 11,
    fontWeight: '600',
  },
  bottomRule: {
    borderTopWidth: 1,
    opacity: 0.35,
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
});
