import { Chapter, SearchResult } from '../types/book';

export function searchInChapters(
  chapters: Chapter[],
  query: string,
  maxResults = 120
): SearchResult[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const lowerQuery = trimmed.toLowerCase();
  const results: SearchResult[] = [];

  for (const chapter of chapters) {
    for (let blockIdx = 0; blockIdx < chapter.blocks.length; blockIdx += 1) {
      const block = chapter.blocks[blockIdx];
      if (block.type === 'divider' || block.type === 'image') continue;
      const text = block.text;
      const lowerText = text.toLowerCase();

      let searchPos = 0;
      while (searchPos < lowerText.length) {
        const matchIdx = lowerText.indexOf(lowerQuery, searchPos);
        if (matchIdx === -1) break;

        const contextStart = Math.max(0, matchIdx - 24);
        const contextEnd = Math.min(text.length, matchIdx + trimmed.length + 42);
        const prefix = contextStart > 0 ? '…' : '';
        const suffix = contextEnd < text.length ? '…' : '';
        const snippet = `${prefix}${text.slice(contextStart, contextEnd)}${suffix}`;

        results.push({
          chapterIndex: chapter.index,
          chapterTitle: chapter.title,
          blockIndex: blockIdx,
          snippet,
          matchStart: matchIdx - contextStart + prefix.length,
          matchLength: trimmed.length,
        });

        if (results.length >= maxResults) {
          return results;
        }
        searchPos = matchIdx + trimmed.length;
      }
    }
  }

  return results;
}
