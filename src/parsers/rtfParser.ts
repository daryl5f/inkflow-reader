import { parseTxtBook, ParsedBookResult } from './txtParser';

const IGNORED_GROUPS = new Set([
  'fonttbl',
  'colortbl',
  'stylesheet',
  'info',
  'pict',
  'header',
  'footer',
  'headerl',
  'headerr',
  'headerf',
  'footerl',
  'footerr',
  'footerf',
  'object',
  'fldinst',
]);

/**
 * Pure TypeScript RTF to plain text converter supporting \par, \line, \uN Unicode escapes,
 * hex \'xx escapes, and skipping metadata/font/style groups.
 */
export function rtfToPlainText(rtf: string): string {
  let out = '';
  let i = 0;
  let depth = 0;
  let skipDepth: number | null = null;
  let ucSkip = 1;

  while (i < rtf.length) {
    const ch = rtf[i];

    if (ch === '{') {
      depth += 1;
      i += 1;
      // Check for ignorable destination \* or known metadata groups
      if (rtf.slice(i, i + 2) === '\\*') {
        if (skipDepth === null) skipDepth = depth;
        i += 2;
      }
      continue;
    }

    if (ch === '}') {
      if (skipDepth !== null && depth <= skipDepth) {
        skipDepth = null;
      }
      depth = Math.max(0, depth - 1);
      i += 1;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      i += 1;
      continue;
    }

    if (ch === '\\') {
      i += 1;
      if (i >= rtf.length) break;
      const next = rtf[i];

      if (next === '\\' || next === '{' || next === '}') {
        if (skipDepth === null) out += next;
        i += 1;
        continue;
      }

      if (next === '~') {
        if (skipDepth === null) out += ' ';
        i += 1;
        continue;
      }

      if (next === "'" && i + 2 < rtf.length) {
        const hex = rtf.slice(i + 1, i + 3);
        const code = parseInt(hex, 16);
        if (skipDepth === null && !Number.isNaN(code)) {
          out += String.fromCharCode(code);
        }
        i += 3;
        continue;
      }

      // Control word
      const wordMatch = rtf.slice(i).match(/^([a-zA-Z]+)(-?\d+)? ?/);
      if (wordMatch) {
        const word = wordMatch[1];
        const param = wordMatch[2] !== undefined ? parseInt(wordMatch[2], 10) : null;
        i += wordMatch[0].length;

        if (IGNORED_GROUPS.has(word) && skipDepth === null) {
          skipDepth = depth;
          continue;
        }

        if (skipDepth !== null) continue;

        if (word === 'uc' && param !== null) {
          ucSkip = Math.max(0, param);
        } else if (word === 'u' && param !== null) {
          const code = param < 0 ? param + 65536 : param;
          out += String.fromCharCode(code);
          // Skip fallback ANSI characters
          let skipped = 0;
          while (skipped < ucSkip && i < rtf.length) {
            if (rtf[i] === '\\' && rtf[i + 1] === "'") {
              i += 4;
            } else {
              i += 1;
            }
            skipped += 1;
          }
        } else if (word === 'par' || word === 'line') {
          out += '\n';
        } else if (word === 'tab') {
          out += '  ';
        }
        continue;
      }

      i += 1;
      continue;
    }

    if (skipDepth === null) {
      out += ch;
    }
    i += 1;
  }

  return out;
}

export function parseRtfBook(rawRtf: string, fileName: string): ParsedBookResult {
  const plainText = rtfToPlainText(rawRtf);
  const parsed = parseTxtBook(plainText, fileName);
  return {
    ...parsed,
    author: parsed.author === '佚名' ? 'RTF 文档' : parsed.author,
  };
}
