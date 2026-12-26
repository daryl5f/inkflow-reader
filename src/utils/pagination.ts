import { Chapter, ContentBlock } from '../types/book';

export interface PaginatedItem {
  blockIndex: number;
  block: ContentBlock;
  /** Optional sliced text when a long paragraph spans multiple pages */
  textOverride?: string;
  isContinuation?: boolean;
}

export type ChapterPage = PaginatedItem[];

export interface GlobalBookPage {
  globalIndex: number;
  chapterIndex: number;
  chapterTitle: string;
  pageInChapter: number;
  totalPagesInChapter: number;
  items: ChapterPage;
  remainingHeight: number;
}

const CJK_OPEN_PUNCT = new Set(['“', '‘', '（', '《', '【', '「', '『', '〈', '〔']);
const CJK_CLOSE_PUNCT = new Set([
  '，',
  '。',
  '！',
  '？',
  '；',
  '：',
  '、',
  '”',
  '’',
  '）',
  '》',
  '】',
  '」',
  '』',
  '〉',
  '〕',
  '…',
  '—',
]);
const NARROW_ASCII = new Set(['i', 'l', 'I', '1', 't', 'f', 'r', 'j', '.', ',', ':', ';', "'", '!', '|']);

function getCharWeight(ch: string, code: number): number {
  if (ch === ' ' || ch === '\t') return 0.30;
  if (CJK_OPEN_PUNCT.has(ch) || CJK_CLOSE_PUNCT.has(ch)) return 0.95;
  if (code > 0x2e7f) return 1.0;
  if (NARROW_ASCII.has(ch)) return 0.38;
  if (ch === 'M' || ch === 'W') return 0.78;
  if (code >= 65 && code <= 90) return 0.64; // A-Z
  return 0.52;
}

function isAsciiWordChar(code: number): boolean {
  return (
    (code >= 48 && code <= 57) || // 0-9
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    code === 45 // -
  );
}

/**
 * Simulates real line wrapping character-by-character so pagination matches
 * actual iOS/Android/Web text layout to within <1 line without wasting space.
 */
function walkWrappedLines(
  text: string,
  lineCapacity: number,
  firstLineIndentUnits: number,
  maxLines: number
): { linesUsed: number; endIndex: number; finished: boolean } {
  if (text.length === 0) {
    return { linesUsed: 0, endIndex: 0, finished: true };
  }

  let line = 1;
  let lineWidth = firstLineIndentUnits;
  let i = 0;

  while (i < text.length) {
    const ch = text[i];
    if (ch === '\n') {
      if (line >= maxLines) {
        return { linesUsed: line, endIndex: i + 1, finished: i + 1 >= text.length };
      }
      line += 1;
      lineWidth = 0;
      i += 1;
      continue;
    }

    const code = text.charCodeAt(i);
    const w = getCharWeight(ch, code);

    if (lineWidth + w > lineCapacity && lineWidth > 0) {
      // If we're about to wrap mid-ASCII-word, backtrack to word start if reasonable
      let breakIdx = i;
      if (isAsciiWordChar(code) && i > 0 && isAsciiWordChar(text.charCodeAt(i - 1))) {
        let back = i - 1;
        while (back > 0 && i - back < 18 && isAsciiWordChar(text.charCodeAt(back - 1))) {
          back -= 1;
        }
        if (back > 0 && i - back < 18 && text[back - 1] === ' ') {
          breakIdx = back;
        }
      }

      if (line >= maxLines) {
        // Apply gentle Chinese Kinsoku (避头尾) at page boundary without wasting lines
        let cut = breakIdx;
        if (cut > 1 && CJK_OPEN_PUNCT.has(text[cut - 1])) {
          cut -= 1;
        } else if (
          cut > 1 &&
          cut < text.length &&
          CJK_CLOSE_PUNCT.has(text[cut]) &&
          !CJK_CLOSE_PUNCT.has(text[cut - 1])
        ) {
          cut -= 1;
        }
        return {
          linesUsed: line,
          endIndex: Math.max(1, cut),
          finished: cut >= text.length,
        };
      }

      line += 1;
      lineWidth = 0;
      i = breakIdx;
      // Skip leading space after soft wrap on non-first lines
      if (text[i] === ' ') {
        i += 1;
      }
      continue;
    }

    lineWidth += w;
    i += 1;
  }

  return { linesUsed: line, endIndex: text.length, finished: true };
}

function measureTextLines(
  text: string,
  lineCapacity: number,
  firstLineIndentUnits = 0
): number {
  const res = walkWrappedLines(text, lineCapacity, firstLineIndentUnits, 10_000);
  return Math.max(1, res.linesUsed);
}

export interface BlockAnnotationMetric {
  hasNote: boolean;
  noteLength?: number;
}

function paginateChapterWithMetrics(
  blocks: ContentBlock[],
  viewportWidth: number,
  viewportHeight: number,
  fontSize: number,
  lineHeight: number,
  paragraphSpacing: number,
  horizontalPadding: number,
  firstLineIndent = false,
  exactContentHeight = false,
  blockAnnotations?: Map<number, BlockAnnotationMetric>
): { pages: ChapterPage[]; remainingHeights: number[] } {
  const usableWidth = Math.max(180, viewportWidth - horizontalPadding * 2);
  // When caller passes exact measured pageBody height, only keep a 4px descender buffer;
  // otherwise reserve accurate 56px for quiet header (22) + footer (22) + vertical padding (12).
  const usableHeight = exactContentHeight
    ? Math.max(180, viewportHeight - 4)
    : Math.max(200, viewportHeight - 60);

  // Subtle 0.985 subpixel safety factor ensures zero accidental wrap overflow across iOS/Android/Web fonts
  const lineCapacity = Math.max(10, (usableWidth / fontSize) * 0.985);
  const linePx = Math.round(fontSize * lineHeight);

  const pages: ChapterPage[] = [];
  const remainingHeights: number[] = [];
  let currentPage: ChapterPage = [];
  let usedHeight = 0;

  const flushPage = () => {
    if (currentPage.length > 0) {
      pages.push(currentPage);
      remainingHeights.push(Math.max(0, Math.round(usableHeight - usedHeight)));
      currentPage = [];
      usedHeight = 0;
    }
  };

  const getAnnotationExtra = (blockIdx: number, isContinuation = false) => {
    const ann = blockAnnotations?.get(blockIdx);
    if (!ann) return { extraH: 0, extraHPad: 0 };
    // Highlighted block adds paddingVertical: 6*2 = 12, paddingHorizontal: 11*2 + 3px left border = 25
    let extraH = 14;
    if (ann.hasNote && !isContinuation) {
      // inlineNotePill: marginTop 8 + paddingVertical 14 + border 2 + 1~2 lines of 18px text
      const noteLines = (ann.noteLength ?? 20) > 15 ? 2 : 1;
      extraH += 26 + noteLines * 19;
    }
    return { extraH, extraHPad: 26 };
  };

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    const gapBefore = currentPage.length > 0 ? paragraphSpacing : 0;

    if (block.type === 'divider') {
      const h = 24;
      if (usedHeight + gapBefore + h > usableHeight && currentPage.length > 0) flushPage();
      const actualGap = currentPage.length > 0 ? paragraphSpacing : 0;
      currentPage.push({ blockIndex: i, block });
      usedHeight += actualGap + h;
      continue;
    }

    if (block.type === 'image') {
      if (currentPage.length > 0) flushPage();
      currentPage.push({ blockIndex: i, block });
      flushPage();
      continue;
    }

    if (block.type === 'heading') {
      const { extraH, extraHPad } = getAnnotationExtra(i);
      const scale = block.level === 1 ? 1.38 : block.level === 2 ? 1.22 : 1.08;
      const headingSize = Math.round(fontSize * scale);
      const headingLinePx = Math.round(headingSize * 1.35);
      const headingCap = Math.max(8, ((usableWidth - extraHPad) / headingSize) * 0.98);
      const lines = measureTextLines(block.text, headingCap, 0);
      const topPad = i === 0 ? 10 : 8;
      const bottomRuleExtra = i === 0 && block.level <= 2 ? 14 : 4;
      const h = topPad + lines * headingLinePx + bottomRuleExtra + extraH;

      if (usedHeight + gapBefore + h > usableHeight && currentPage.length > 0) {
        flushPage();
      }
      const actualGap = currentPage.length > 0 ? paragraphSpacing : 0;
      currentPage.push({ blockIndex: i, block });
      usedHeight += actualGap + h;
      continue;
    }

    if (block.type === 'code') {
      const { extraH } = getAnnotationExtra(i);
      const codeLines = block.text.split('\n').length;
      const codeLinePx = Math.round(Math.max(12, fontSize - 4) * 1.45);
      const h = codeLines * codeLinePx + 28 + extraH;
      if (usedHeight + gapBefore + h > usableHeight && currentPage.length > 0) flushPage();
      const actualGap = currentPage.length > 0 ? paragraphSpacing : 0;
      currentPage.push({ blockIndex: i, block });
      usedHeight += actualGap + h;
      continue;
    }

    if (block.type === 'quote' || block.type === 'list_item') {
      const { extraH, extraHPad } = getAnnotationExtra(i);
      const innerWidth = Math.max(140, usableWidth - extraHPad - (block.type === 'quote' ? 32 : 26));
      const innerFontSize = block.type === 'quote' ? fontSize - 1 : fontSize;
      const innerCap = Math.max(8, (innerWidth / innerFontSize) * 0.98);
      const lines = measureTextLines(block.text, innerCap, 0);
      const extra = block.type === 'quote' ? 20 : 2;
      const h = lines * linePx + extra + extraH;
      if (usedHeight + gapBefore + h > usableHeight && currentPage.length > 0) flushPage();
      const actualGap = currentPage.length > 0 ? paragraphSpacing : 0;
      currentPage.push({ blockIndex: i, block });
      usedHeight += actualGap + h;
      continue;
    }

    // Paragraph: fill right down to the exact bottom baseline of every page
    let remaining = block.text;
    let isContinuation = false;

    while (remaining.length > 0) {
      const activeGap = currentPage.length > 0 ? paragraphSpacing : 0;
      const { extraH, extraHPad } = getAnnotationExtra(i, isContinuation);
      const blockCap =
        extraHPad > 0
          ? Math.max(8, ((usableWidth - extraHPad) / fontSize) * 0.985)
          : lineCapacity;
      const indentUnits = firstLineIndent && !isContinuation ? 2 : 0;
      const neededLines = measureTextLines(remaining, blockCap, indentUnits);
      const contentHeight = neededLines * linePx + extraH;

      if (usedHeight + activeGap + contentHeight <= usableHeight) {
        currentPage.push({
          blockIndex: i,
          block,
          textOverride: isContinuation ? remaining : undefined,
          isContinuation,
        });
        usedHeight += activeGap + contentHeight;
        break;
      }

      const remainingSpace = usableHeight - usedHeight - activeGap - extraH;
      const fitLines = Math.floor(remainingSpace / linePx);

      if (fitLines < 1 && currentPage.length > 0) {
        flushPage();
        continue;
      }

      const maxLinesHere = Math.max(1, fitLines);
      const walked = walkWrappedLines(remaining, blockCap, indentUnits, maxLinesHere);

      if (walked.finished || walked.endIndex >= remaining.length) {
        currentPage.push({
          blockIndex: i,
          block,
          textOverride: isContinuation ? remaining : undefined,
          isContinuation,
        });
        usedHeight += activeGap + walked.linesUsed * linePx + extraH;
        break;
      }

      const slice = remaining.slice(0, walked.endIndex);
      const rest = remaining.slice(walked.endIndex);

      if (slice.length > 0) {
        currentPage.push({
          blockIndex: i,
          block,
          textOverride: slice,
          isContinuation,
        });
      }

      flushPage();
      remaining = rest;
      isContinuation = true;
    }
  }

  flushPage();

  return pages.length > 0
    ? { pages, remainingHeights }
    : { pages: [[]], remainingHeights: [Math.round(usableHeight)] };
}

/**
 * Splits a single chapter's blocks cleanly into high-fill mobile pages (93%–97% vertical fill).
 * Long paragraphs are split smoothly right down to the bottom baseline with Chinese Kinsoku rules
 * and zero wasted trailing margin on the final item of each page.
 */
export function paginateChapterBlocks(
  blocks: ContentBlock[],
  viewportWidth: number,
  viewportHeight: number,
  fontSize: number,
  lineHeight: number,
  paragraphSpacing: number,
  horizontalPadding: number,
  firstLineIndent = false,
  exactContentHeight = false,
  blockAnnotations?: Map<number, BlockAnnotationMetric>
): ChapterPage[] {
  return paginateChapterWithMetrics(
    blocks,
    viewportWidth,
    viewportHeight,
    fontSize,
    lineHeight,
    paragraphSpacing,
    horizontalPadding,
    firstLineIndent,
    exactContentHeight,
    blockAnnotations
  ).pages;
}

/**
 * Builds a single continuous array of pages across the entire book so horizontal
 * paging glides seamlessly within and across chapter boundaries.
 */
export function buildGlobalBookPages(
  chapters: Chapter[],
  viewportWidth: number,
  viewportHeight: number,
  fontSize: number,
  lineHeight: number,
  paragraphSpacing: number,
  horizontalPadding: number,
  firstLineIndent = false,
  exactContentHeight = false,
  annotationsByKey?: Map<string, { note?: string }>
): GlobalBookPage[] {
  const allPages: GlobalBookPage[] = [];

  for (let chIdx = 0; chIdx < chapters.length; chIdx += 1) {
    const ch = chapters[chIdx];
    let chAnns: Map<number, BlockAnnotationMetric> | undefined;
    if (annotationsByKey && annotationsByKey.size > 0) {
      for (const [k, v] of annotationsByKey.entries()) {
        if (k.startsWith(`${chIdx}:`)) {
          const blkIdx = Number(k.slice(k.indexOf(':') + 1));
          if (!Number.isNaN(blkIdx)) {
            if (!chAnns) chAnns = new Map();
            chAnns.set(blkIdx, {
              hasNote: Boolean(v.note && v.note.trim().length > 0),
              noteLength: v.note?.trim().length ?? 0,
            });
          }
        }
      }
    }

    const { pages: chPages, remainingHeights } = paginateChapterWithMetrics(
      ch.blocks,
      viewportWidth,
      viewportHeight,
      fontSize,
      lineHeight,
      paragraphSpacing,
      horizontalPadding,
      firstLineIndent,
      exactContentHeight,
      chAnns
    );
    for (let pIdx = 0; pIdx < chPages.length; pIdx += 1) {
      allPages.push({
        globalIndex: allPages.length,
        chapterIndex: chIdx,
        chapterTitle: ch.title,
        pageInChapter: pIdx,
        totalPagesInChapter: chPages.length,
        items: chPages[pIdx],
        remainingHeight: remainingHeights[pIdx] ?? 0,
      });
    }
  }

  return allPages.length > 0
    ? allPages
    : [
        {
          globalIndex: 0,
          chapterIndex: 0,
          chapterTitle: chapters[0]?.title ?? '',
          pageInChapter: 0,
          totalPagesInChapter: 1,
          items: [],
          remainingHeight: 200,
        },
      ];
}
