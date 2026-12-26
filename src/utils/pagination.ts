import { ContentBlock } from '../types/book';

export interface PaginatedItem {
  blockIndex: number;
  block: ContentBlock;
}

export type ChapterPage = PaginatedItem[];

/**
 * Estimates visual block heights and packs chapter blocks cleanly into screen-sized pages
 * for Paged Reading Mode without splitting sentences awkwardly.
 */
export function paginateChapterBlocks(
  blocks: ContentBlock[],
  viewportWidth: number,
  viewportHeight: number,
  fontSize: number,
  lineHeight: number,
  paragraphSpacing: number,
  horizontalPadding: number
): ChapterPage[] {
  const usableWidth = Math.max(200, viewportWidth - horizontalPadding * 2);
  const usableHeight = Math.max(260, viewportHeight - 132);
  const charsPerLine = Math.max(12, Math.floor(usableWidth / (fontSize * 0.98)));
  const linePx = fontSize * lineHeight;

  const pages: ChapterPage[] = [];
  let currentPage: ChapterPage = [];
  let usedHeight = 0;

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    let blockHeight = paragraphSpacing + linePx;

    if (block.type === 'divider') {
      blockHeight = 28;
    } else if (block.type === 'image') {
      blockHeight = Math.max(usableHeight * 0.88, 320);
    } else if (block.type === 'heading') {
      const headingSize = block.level === 1 ? fontSize * 1.45 : block.level === 2 ? fontSize * 1.25 : fontSize * 1.1;
      const lines = Math.max(1, Math.ceil(block.text.length / Math.max(8, Math.floor(usableWidth / (headingSize * 1.02)))));
      blockHeight = lines * headingSize * 1.4 + paragraphSpacing * 1.4;
    } else if (block.type === 'code') {
      const codeLines = block.text.split('\n').length;
      blockHeight = codeLines * (fontSize * 0.85 * 1.45) + 28 + paragraphSpacing;
    } else if (block.type === 'quote') {
      const lines = Math.max(1, Math.ceil(block.text.length / Math.max(10, charsPerLine - 2)));
      blockHeight = lines * linePx + 20 + paragraphSpacing;
    } else {
      const lines = Math.max(1, Math.ceil((block.text.length + 2) / charsPerLine));
      blockHeight = lines * linePx + paragraphSpacing;
    }

    if (usedHeight + blockHeight > usableHeight && currentPage.length > 0) {
      pages.push(currentPage);
      currentPage = [];
      usedHeight = 0;
    }

    currentPage.push({ blockIndex: i, block });
    usedHeight += blockHeight;
  }

  if (currentPage.length > 0) {
    pages.push(currentPage);
  }

  return pages.length > 0 ? pages : [[]];
}
