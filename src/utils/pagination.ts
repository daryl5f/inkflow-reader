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
}

function estimateCharWeight(text: string): number {
  let units = 0;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    // CJK & fullwidth characters occupy ~1em; ASCII occupies ~0.54em
    units += code > 0x2e7f ? 1.0 : 0.54;
  }
  return units;
}

function takeCharsFittingUnits(text: string, maxUnits: number): number {
  let units = 0;
  let cut = 0;
  for (let i = 0; i < text.length; i += 1) {
    const w = text.charCodeAt(i) > 0x2e7f ? 1.0 : 0.54;
    if (units + w > maxUnits) break;
    units += w;
    cut = i + 1;
  }
  if (cut <= 0) return Math.min(text.length, 1);
  if (cut >= text.length) return text.length;

  // Prefer breaking at natural sentence/clause boundary or space near the end
  const searchFloor = Math.max(1, Math.floor(cut * 0.72));
  for (let i = cut; i >= searchFloor; i -= 1) {
    const ch = text[i - 1];
    if ('。！？；，、.!?;, \n'.includes(ch)) {
      return i;
    }
  }
  return cut;
}

/**
 * Splits a single chapter's blocks cleanly into fixed-height mobile pages.
 * Long paragraphs are automatically split across pages so pages fill evenly
 * without needing a nested vertical ScrollView inside Paged Mode.
 */
export function paginateChapterBlocks(
  blocks: ContentBlock[],
  viewportWidth: number,
  viewportHeight: number,
  fontSize: number,
  lineHeight: number,
  paragraphSpacing: number,
  horizontalPadding: number,
  firstLineIndent = false
): ChapterPage[] {
  const usableWidth = Math.max(200, viewportWidth - horizontalPadding * 2);
  // Reserve quiet top header + bottom status footer + comfortable breathing margin
  const usableHeight = Math.max(240, viewportHeight - 136);
  const unitsPerLine = Math.max(11, usableWidth / (fontSize * 1.03));
  const linePx = fontSize * lineHeight;

  const pages: ChapterPage[] = [];
  let currentPage: ChapterPage = [];
  let usedHeight = 0;

  const flushPage = () => {
    if (currentPage.length > 0) {
      pages.push(currentPage);
      currentPage = [];
      usedHeight = 0;
    }
  };

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];

    if (block.type === 'divider') {
      const h = 28;
      if (usedHeight + h > usableHeight && currentPage.length > 0) flushPage();
      currentPage.push({ blockIndex: i, block });
      usedHeight += h;
      continue;
    }

    if (block.type === 'image') {
      if (currentPage.length > 0) flushPage();
      currentPage.push({ blockIndex: i, block });
      flushPage();
      continue;
    }

    if (block.type === 'heading') {
      const scale = block.level === 1 ? 1.42 : block.level === 2 ? 1.24 : 1.1;
      const headingSize = fontSize * scale;
      const headingUnitsPerLine = Math.max(8, usableWidth / (headingSize * 1.04));
      const lines = Math.max(1, Math.ceil(estimateCharWeight(block.text) / headingUnitsPerLine));
      const topPad = i === 0 ? 18 : 10;
      const h = topPad + lines * headingSize * 1.38 + paragraphSpacing * 1.2;
      if (usedHeight + h > usableHeight && currentPage.length > 0) flushPage();
      currentPage.push({ blockIndex: i, block });
      usedHeight += h;
      continue;
    }

    if (block.type === 'code') {
      const codeLines = block.text.split('\n').length;
      const h = codeLines * (Math.max(12, fontSize - 4) * 1.48) + 32 + paragraphSpacing;
      if (usedHeight + h > usableHeight && currentPage.length > 0) flushPage();
      currentPage.push({ blockIndex: i, block });
      usedHeight += h;
      continue;
    }

    if (block.type === 'quote' || block.type === 'list_item') {
      const innerUnits = Math.max(9, unitsPerLine - 2.2);
      const lines = Math.max(1, Math.ceil(estimateCharWeight(block.text) / innerUnits));
      const extra = block.type === 'quote' ? 22 : 4;
      const h = lines * linePx + extra + paragraphSpacing;
      if (usedHeight + h > usableHeight && currentPage.length > 0) flushPage();
      currentPage.push({ blockIndex: i, block });
      usedHeight += h;
      continue;
    }

    // Paragraph: split gracefully across pages when needed
    let remaining = block.text;
    let isContinuation = false;

    while (remaining.length > 0) {
      const indentUnits = firstLineIndent && !isContinuation ? 2 : 0;
      const neededLines = Math.max(
        1,
        Math.ceil((estimateCharWeight(remaining) + indentUnits) / unitsPerLine)
      );
      const fullHeight = neededLines * linePx + paragraphSpacing;

      if (usedHeight + fullHeight <= usableHeight) {
        currentPage.push({
          blockIndex: i,
          block,
          textOverride: isContinuation ? remaining : undefined,
          isContinuation,
        });
        usedHeight += fullHeight;
        break;
      }

      const remainingSpace = usableHeight - usedHeight;
      const fitLines = Math.floor((remainingSpace - 4) / linePx);

      if (fitLines < 2 && currentPage.length > 0) {
        flushPage();
        continue;
      }

      const maxLinesForSlice = Math.max(1, Math.floor((usableHeight - usedHeight - 4) / linePx));
      const maxUnitsForSlice = Math.max(4, maxLinesForSlice * unitsPerLine - indentUnits);
      const cut = takeCharsFittingUnits(remaining, maxUnitsForSlice);
      const slice = remaining.slice(0, cut).trimEnd();
      const rest = remaining.slice(cut).trimStart();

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

  return pages.length > 0 ? pages : [[]];
}

/**
 * Builds a single continuous array of pages across the entire book so horizontal
 * paging glides seamlessly within and across chapter boundaries (ZenReader / Apple Books feel).
 */
export function buildGlobalBookPages(
  chapters: Chapter[],
  viewportWidth: number,
  viewportHeight: number,
  fontSize: number,
  lineHeight: number,
  paragraphSpacing: number,
  horizontalPadding: number,
  firstLineIndent = false
): GlobalBookPage[] {
  const allPages: GlobalBookPage[] = [];

  for (let chIdx = 0; chIdx < chapters.length; chIdx += 1) {
    const ch = chapters[chIdx];
    const chPages = paginateChapterBlocks(
      ch.blocks,
      viewportWidth,
      viewportHeight,
      fontSize,
      lineHeight,
      paragraphSpacing,
      horizontalPadding,
      firstLineIndent
    );
    for (let pIdx = 0; pIdx < chPages.length; pIdx += 1) {
      allPages.push({
        globalIndex: allPages.length,
        chapterIndex: chIdx,
        chapterTitle: ch.title,
        pageInChapter: pIdx,
        totalPagesInChapter: chPages.length,
        items: chPages[pIdx],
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
        },
      ];
}
