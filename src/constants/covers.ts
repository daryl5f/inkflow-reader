export const BOOK_COVER_PALETTES: { bg: string; accent: string }[] = [
  { bg: '#2C3E50', accent: '#D4A373' },
  { bg: '#5C3A2E', accent: '#E6CCB2' },
  { bg: '#264653', accent: '#E9C46A' },
  { bg: '#3B4D3B', accent: '#C8D5B9' },
  { bg: '#4A3B5C', accent: '#DFC5E8' },
  { bg: '#6B3E4B', accent: '#F2C6B4' },
  { bg: '#1F3A52', accent: '#8FB8DE' },
  { bg: '#4F4639', accent: '#E5CFA0' },
];

export function pickCoverPalette(seed: string): { bg: string; accent: string } {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return BOOK_COVER_PALETTES[hash % BOOK_COVER_PALETTES.length];
}
