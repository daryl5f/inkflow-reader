import React, { useEffect, useMemo, useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { READER_THEMES } from '../constants/themes';
import { TRANSLATIONS } from '../i18n/translations';
import { base64ToBytes } from '../parsers/encoding';
import { AppLanguage, ReaderThemeId } from '../types/book';

interface PdfOriginalViewerProps {
  pdfBase64: string;
  pageNumber: number;
  totalPages: number;
  themeId: ReaderThemeId;
  language?: AppLanguage;
  onSwitchToReflow: () => void;
}

export const PdfOriginalViewer: React.FC<PdfOriginalViewerProps> = ({
  pdfBase64,
  pageNumber,
  totalPages,
  themeId,
  language = 'zh',
  onSwitchToReflow,
}) => {
  const theme = READER_THEMES[themeId];
  const t = TRANSLATIONS[language];
  const [zoom, setZoom] = useState(100);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
      return undefined;
    }
    const bytes = base64ToBytes(pdfBase64);
    const copy = new Uint8Array(bytes.length);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [pdfBase64]);

  const nativeHtml = useMemo(() => {
    const safeBase64 = pdfBase64.replace(/[\r\n]/g, '');
    return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=${(zoom / 100).toFixed(2)}, maximum-scale=4.0, user-scalable=yes" />
  <style>
    html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: ${theme.background}; }
    embed, iframe, object { width: 100%; height: 100%; border: none; }
  </style>
</head>
<body>
  <object data="data:application/pdf;base64,${safeBase64}#page=${pageNumber}&zoom=${zoom}" type="application/pdf">
    <p style="font-family: -apple-system, sans-serif; padding: 20px; color: ${theme.text};">
      PDF inline preview unavailable. Switch to Reflow Text mode to read.
    </p>
  </object>
</body>
</html>`;
  }, [pdfBase64, pageNumber, zoom, theme.background, theme.text]);

  const renderViewer = () => {
    if (Platform.OS === 'web') {
      const iframeSrc = blobUrl
        ? `${blobUrl}#page=${pageNumber}&zoom=${zoom}`
        : `data:application/pdf;base64,${pdfBase64}#page=${pageNumber}`;

      return React.createElement('iframe', {
        title: t.reader.originalPdf,
        src: iframeSrc,
        style: {
          width: '100%',
          height: '100%',
          border: 'none',
          backgroundColor: theme.surfaceMuted,
          borderRadius: 12,
        },
      });
    }

    const WebViewModule = require('react-native-webview');
    const WebView = WebViewModule.WebView;
    return (
      <WebView
        originWhitelist={['*']}
        source={{ html: nativeHtml }}
        style={styles.webview}
        scalesPageToFit
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.zoomBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        <Text style={[styles.pageHint, { color: theme.textSecondary }]}>
          {t.reader.pdfPageInfo(totalPages)}
        </Text>
        <View style={styles.zoomControls}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Zoom out"
            onPress={() => setZoom((z) => Math.max(50, z - 25))}
            style={[styles.zoomBtn, { backgroundColor: theme.segmentTrack }]}
          >
            <Ionicons name="remove" size={18} color={theme.text} />
          </TouchableOpacity>
          <Text style={[styles.zoomValue, { color: theme.text }]}>{zoom}%</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Zoom in"
            onPress={() => setZoom((z) => Math.min(250, z + 25))}
            style={[styles.zoomBtn, { backgroundColor: theme.segmentTrack }]}
          >
            <Ionicons name="add" size={18} color={theme.text} />
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={onSwitchToReflow}
            style={[styles.reflowBtn, { backgroundColor: theme.accentSoft }]}
          >
            <Text style={[styles.reflowBtnText, { color: theme.accent }]}>
              {t.reader.switchToReflow}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.viewerFrame}>{renderViewer()}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  zoomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pageHint: {
    fontSize: 13,
    fontWeight: '600',
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  zoomBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomValue: {
    fontSize: 13,
    fontWeight: '600',
    minWidth: 42,
    textAlign: 'center',
  },
  reflowBtn: {
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  reflowBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  viewerFrame: {
    flex: 1,
    padding: 10,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
});
