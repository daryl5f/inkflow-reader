import JSZip from 'jszip';
import { Chapter } from '../types/book';
import { ParsedBookResult } from './txtParser';

const IMAGE_MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

function getImageMime(path: string): string | null {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return IMAGE_MIME_BY_EXT[ext] ?? null;
}

export async function parseCbzBook(bytes: Uint8Array, fileName: string): Promise<ParsedBookResult> {
  const zip = await JSZip.loadAsync(bytes);
  const title = fileName.replace(/\.[^/.]+$/, '').trim() || '漫画图集';

  const imageEntries: { name: string; mime: string; entry: JSZip.JSZipObject }[] = [];
  zip.forEach((relativePath, entry) => {
    if (entry.dir || relativePath.startsWith('__MACOSX') || relativePath.includes('/.')) return;
    const mime = getImageMime(relativePath);
    if (mime) {
      imageEntries.push({ name: relativePath, mime, entry });
    }
  });

  // Natural sort (page1, page2, ..., page10)
  imageEntries.sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );

  if (imageEntries.length === 0) {
    throw new Error('该 CBZ 压缩包内未找到可读图片页（支持 JPG / PNG / WebP）。');
  }

  // Cap per-import pages safely for AsyncStorage memory budget
  const limited = imageEntries.slice(0, 60);
  const chapters: Chapter[] = [];
  let coverImageUri: string | undefined;

  for (let i = 0; i < limited.length; i += 1) {
    const item = limited[i];
    const b64 = await item.entry.async('base64');
    const dataUri = `data:${item.mime};base64,${b64}`;
    if (i === 0) coverImageUri = dataUri;

    const pageTitle = `第 ${i + 1} 页`;
    chapters.push({
      id: `cbz-p-${i}`,
      index: i,
      title: pageTitle,
      blocks: [
        {
          type: 'image',
          uri: dataUri,
          caption: `${pageTitle} / 共 ${limited.length} 页`,
        },
      ],
      plainText: pageTitle,
      wordCount: 0,
    });
  }

  return {
    title,
    author: 'CBZ 漫画图集',
    coverImageUri,
    chapters,
    totalWords: chapters.length,
  };
}
