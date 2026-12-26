const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function bytesToBase64(bytes: Uint8Array): string {
  let result = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const a = bytes[i];
    const b = i + 1 < len ? bytes[i + 1] : 0;
    const c = i + 2 < len ? bytes[i + 2] : 0;
    const triplet = (a << 16) | (b << 8) | c;
    result += BASE64_CHARS[(triplet >> 18) & 0x3f];
    result += BASE64_CHARS[(triplet >> 12) & 0x3f];
    result += i + 1 < len ? BASE64_CHARS[(triplet >> 6) & 0x3f] : '=';
    result += i + 2 < len ? BASE64_CHARS[triplet & 0x3f] : '=';
  }
  return result;
}

export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/[\r\n\s]/g, '');
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const outputLen = Math.floor((clean.length * 3) / 4) - padding;
  const out = new Uint8Array(outputLen);

  let outIdx = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const c1 = BASE64_CHARS.indexOf(clean[i]);
    const c2 = BASE64_CHARS.indexOf(clean[i + 1]);
    const c3 = clean[i + 2] === '=' ? 0 : BASE64_CHARS.indexOf(clean[i + 2]);
    const c4 = clean[i + 3] === '=' ? 0 : BASE64_CHARS.indexOf(clean[i + 3]);
    const triplet = (c1 << 18) | (c2 << 12) | (c3 << 6) | c4;

    if (outIdx < outputLen) out[outIdx++] = (triplet >> 16) & 0xff;
    if (outIdx < outputLen) out[outIdx++] = (triplet >> 8) & 0xff;
    if (outIdx < outputLen) out[outIdx++] = triplet & 0xff;
  }
  return out;
}

function tryDecode(bytes: Uint8Array, encoding: string, fatal = false): string | null {
  try {
    if (typeof TextDecoder === 'undefined') return null;
    const decoder = new TextDecoder(encoding, { fatal });
    return decoder.decode(bytes);
  } catch {
    return null;
  }
}

function fallbackUtf8Decode(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  while (i < bytes.length) {
    const b1 = bytes[i++];
    if (b1 < 0x80) {
      out += String.fromCharCode(b1);
    } else if ((b1 & 0xe0) === 0xc0 && i < bytes.length) {
      const b2 = bytes[i++];
      out += String.fromCharCode(((b1 & 0x1f) << 6) | (b2 & 0x3f));
    } else if ((b1 & 0xf0) === 0xe0 && i + 1 < bytes.length) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      out += String.fromCharCode(((b1 & 0x0f) << 12) | ((b2 & 0x3f) << 6) | (b3 & 0x3f));
    } else if ((b1 & 0xf8) === 0xf0 && i + 2 < bytes.length) {
      const b2 = bytes[i++];
      const b3 = bytes[i++];
      const b4 = bytes[i++];
      const cp = ((b1 & 0x07) << 18) | ((b2 & 0x3f) << 12) | ((b3 & 0x3f) << 6) | (b4 & 0x3f);
      const adj = cp - 0x10000;
      out += String.fromCharCode(0xd800 + (adj >> 10), 0xdc00 + (adj & 0x3ff));
    } else {
      out += '\uFFFD';
    }
  }
  return out;
}

/**
 * Automatically detects UTF-8 (with or without BOM), UTF-16LE/BE, or GB18030/GBK.
 */
export function decodeTextBytes(bytes: Uint8Array): { text: string; encoding: string } {
  if (bytes.length >= 3 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    const slice = bytes.subarray(3);
    return { text: tryDecode(slice, 'utf-8') ?? fallbackUtf8Decode(slice), encoding: 'utf-8-bom' };
  }

  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xfe) {
    const decoded = tryDecode(bytes.subarray(2), 'utf-16le');
    if (decoded !== null) return { text: decoded, encoding: 'utf-16le' };
  }

  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    const decoded = tryDecode(bytes.subarray(2), 'utf-16be');
    if (decoded !== null) return { text: decoded, encoding: 'utf-16be' };
  }

  const strictUtf8 = tryDecode(bytes, 'utf-8', true);
  if (strictUtf8 !== null) {
    return { text: strictUtf8, encoding: 'utf-8' };
  }

  for (const enc of ['gb18030', 'gbk', 'big5']) {
    const decoded = tryDecode(bytes, enc, false);
    if (decoded !== null && !decoded.includes('\uFFFD\uFFFD\uFFFD')) {
      return { text: decoded, encoding: enc };
    }
  }

  return {
    text: tryDecode(bytes, 'utf-8', false) ?? fallbackUtf8Decode(bytes),
    encoding: 'utf-8-fallback',
  };
}

export function countReadableWords(text: string): number {
  const cjkMatches = text.match(/[\u4e00-\u9fff\u3400-\u4dbf]/g);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjk = text.replace(/[\u4e00-\u9fff\u3400-\u4dbf]/g, ' ');
  const latinWords = nonCjk.trim() ? nonCjk.trim().split(/\s+/).filter(Boolean).length : 0;
  return cjkCount + latinWords;
}
