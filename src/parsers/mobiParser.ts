import { decodeTextBytes } from './encoding';
import { parseHtmlBook } from './htmlParser';
import { ParsedBookResult } from './txtParser';

function readUint16BE(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] << 8) | bytes[offset + 1];
}

function readUint32BE(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] << 24) |
      (bytes[offset + 1] << 16) |
      (bytes[offset + 2] << 8) |
      bytes[offset + 3]) >>>
    0
  );
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = '';
  const end = Math.min(bytes.length, offset + length);
  for (let i = offset; i < end; i += 1) {
    if (bytes[i] === 0) break;
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

/**
 * Decompresses PalmDOC LZ77 record payload used by unencrypted MOBI / PRC / AZW ebooks.
 */
export function decompressPalmDoc(input: Uint8Array): Uint8Array {
  const out: number[] = [];
  let i = 0;

  while (i < input.length) {
    const c = input[i++];
    if (c === 0) {
      out.push(0);
    } else if (c >= 1 && c <= 8) {
      // Literal copy of next c bytes
      for (let j = 0; j < c && i < input.length; j += 1) {
        out.push(input[i++]);
      }
    } else if (c <= 0x7f) {
      out.push(c);
    } else if (c >= 0xc0) {
      // Space + (c ^ 0x80)
      out.push(0x20, c ^ 0x80);
    } else {
      // LZ77 back-reference pair (0x80..0xbf)
      if (i >= input.length) break;
      const next = input[i++];
      const combined = ((c << 8) | next) & 0x3fff;
      const distance = combined >> 3;
      const length = (combined & 0x07) + 3;
      if (distance > 0 && distance <= out.length) {
        for (let j = 0; j < length; j += 1) {
          out.push(out[out.length - distance]);
        }
      }
    }
  }

  return new Uint8Array(out);
}

function stripTrailingEntries(record: Uint8Array, extraFlags: number): Uint8Array {
  let end = record.length;
  for (let bit = 15; bit >= 1; bit -= 1) {
    if ((extraFlags & (1 << bit)) !== 0) {
      // Variable-width trailing size (backward)
      let size = 0;
      let shift = 0;
      while (end > 0) {
        end -= 1;
        const b = record[end];
        size |= (b & 0x7f) << shift;
        shift += 7;
        if ((b & 0x80) !== 0) break;
      }
      end = Math.max(0, end - size);
    }
  }
  if ((extraFlags & 1) !== 0 && end > 0) {
    const multibyteOverlap = (record[end - 1] & 0x03) + 1;
    end = Math.max(0, end - multibyteOverlap);
  }
  return record.subarray(0, end);
}

export function parseMobiBook(bytes: Uint8Array, fileName: string): ParsedBookResult {
  if (bytes.length < 86) {
    throw new Error('无效的 MOBI / AZW 文件：文件头不完整');
  }

  const pdbName = readAscii(bytes, 0, 32).replace(/_/g, ' ').trim();
  const numRecords = readUint16BE(bytes, 76);
  if (numRecords < 2 || 78 + numRecords * 8 > bytes.length) {
    throw new Error('无效的 MOBI / AZW 文件：记录表损坏');
  }

  const recordOffsets: number[] = [];
  for (let r = 0; r < numRecords; r += 1) {
    recordOffsets.push(readUint32BE(bytes, 78 + r * 8));
  }

  const rec0Start = recordOffsets[0];
  const rec0End = recordOffsets[1] ?? bytes.length;
  const rec0 = bytes.subarray(rec0Start, rec0End);

  const compression = readUint16BE(rec0, 0);
  const textRecordCount = readUint16BE(rec0, 8);
  const encryptionType = readUint16BE(rec0, 12);

  if (encryptionType !== 0) {
    throw new Error('该 MOBI / AZW 文件带有 Kindle DRM 加密，暂仅支持无加密电子书。');
  }

  let title = pdbName || fileName.replace(/\.[^/.]+$/, '').trim() || 'MOBI 电子书';
  let author = '佚名';
  let extraFlags = 0;

  // Parse MOBI header if present
  if (rec0.length >= 132 && readAscii(rec0, 16, 4) === 'MOBI') {
    const mobiHeaderLen = readUint32BE(rec0, 20);
    const fullNameOffset = readUint32BE(rec0, 84);
    const fullNameLen = readUint32BE(rec0, 88);
    if (fullNameLen > 0 && fullNameOffset + fullNameLen <= rec0.length) {
      const decodedTitle = decodeTextBytes(
        rec0.subarray(fullNameOffset, fullNameOffset + fullNameLen)
      ).text.trim();
      if (decodedTitle) title = decodedTitle;
    }

    if (mobiHeaderLen >= 228 && rec0.length >= 244) {
      extraFlags = readUint32BE(rec0, 240);
    }

    // Parse EXTH metadata for author (type 100) and updated title (type 503)
    const exthFlags = readUint32BE(rec0, 128);
    const exthStart = 16 + mobiHeaderLen;
    if ((exthFlags & 0x40) !== 0 && exthStart + 12 <= rec0.length) {
      if (readAscii(rec0, exthStart, 4) === 'EXTH') {
        const exthCount = readUint32BE(rec0, exthStart + 8);
        let pos = exthStart + 12;
        for (let k = 0; k < exthCount && pos + 8 <= rec0.length; k += 1) {
          const recType = readUint32BE(rec0, pos);
          const recLen = readUint32BE(rec0, pos + 4);
          if (recLen < 8 || pos + recLen > rec0.length) break;
          const payload = rec0.subarray(pos + 8, pos + recLen);
          const val = decodeTextBytes(payload).text.trim();
          if (recType === 100 && val) author = val;
          if (recType === 503 && val) title = val;
          pos += recLen;
        }
      }
    }
  }

  const maxRecords = Math.min(textRecordCount, numRecords - 1);
  const chunks: Uint8Array[] = [];
  let totalLen = 0;

  for (let i = 1; i <= maxRecords; i += 1) {
    const start = recordOffsets[i];
    const end = i + 1 < recordOffsets.length ? recordOffsets[i + 1] : bytes.length;
    if (start >= end || start >= bytes.length) continue;

    const rawRec = stripTrailingEntries(bytes.subarray(start, Math.min(end, bytes.length)), extraFlags);
    let decoded: Uint8Array;
    if (compression === 1) {
      decoded = rawRec;
    } else if (compression === 2) {
      decoded = decompressPalmDoc(rawRec);
    } else {
      throw new Error('暂不支持 HUFF/CDIC 压缩格式的 MOBI 文件，建议转换为 EPUB 导入。');
    }
    chunks.push(decoded);
    totalLen += decoded.length;
  }

  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  const htmlText = decodeTextBytes(merged).text;
  const parsed = parseHtmlBook(htmlText, `${title}.html`);

  return {
    ...parsed,
    title,
    author: author !== '佚名' ? author : parsed.author === 'HTML 文档' ? '佚名' : parsed.author,
  };
}
