import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';
import { base64ToBytes } from '../parsers/encoding';
import { parseBookFile } from '../parsers';
import { Book, BookContent } from '../types/book';

export interface ImportBookResult {
  canceled: boolean;
  book?: Book;
  content?: BookContent;
  detectedEncoding?: string;
}

async function readAssetBytes(asset: DocumentPicker.DocumentPickerAsset): Promise<Uint8Array> {
  if (Platform.OS === 'web') {
    const webFile = (asset as { file?: File }).file;
    if (webFile && typeof webFile.arrayBuffer === 'function') {
      const buffer = await webFile.arrayBuffer();
      return new Uint8Array(buffer);
    }
    const response = await fetch(asset.uri);
    const buffer = await response.arrayBuffer();
    return new Uint8Array(buffer);
  }

  // Native iOS & Android via Expo FileSystem
  const base64 = await FileSystem.readAsStringAsync(asset.uri, {
    encoding: 'base64',
  });
  return base64ToBytes(base64);
}

export async function pickAndImportBook(): Promise<ImportBookResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [
      'text/plain',
      'text/markdown',
      'text/html',
      'application/xhtml+xml',
      'application/epub+zip',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/rtf',
      'text/rtf',
      'application/x-mobipocket-ebook',
      'application/x-fictionbook+xml',
      'application/vnd.comicbook+zip',
      'application/octet-stream',
      '*/*',
    ],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled || !result.assets || result.assets.length === 0) {
    return { canceled: true };
  }

  const asset = result.assets[0];
  const fileName = asset.name || '未命名图书.txt';
  const bytes = await readAssetBytes(asset);

  const parsed = await parseBookFile({
    fileName,
    mimeType: asset.mimeType,
    bytes,
    fileSize: asset.size ?? bytes.length,
  });

  return {
    canceled: false,
    book: parsed.book,
    content: parsed.content,
    detectedEncoding: parsed.detectedEncoding,
  };
}
