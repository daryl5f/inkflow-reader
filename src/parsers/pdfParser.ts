import { Chapter, ContentBlock, PdfPageData } from '../types/book';
import { bytesToBase64, countReadableWords } from './encoding';
import { ParsedBookResult } from './txtParser';

export interface ParsedPdfResult extends ParsedBookResult {
  pdfBase64: string;
  pdfPages: PdfPageData[];
}

function bytesToLatin1(bytes: Uint8Array): string {
  let out = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    out += String.fromCharCode(...slice);
  }
  return out;
}

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\r')
    .replace(/\\t/g, '\t')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\');
}

function decodePdfHexString(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  if (clean.length < 4) return '';

  // UTF-16BE BOM: FEFF
  if (clean.toUpperCase().startsWith('FEFF')) {
    let out = '';
    for (let i = 4; i + 3 < clean.length; i += 4) {
      const code = parseInt(clean.slice(i, i + 4), 16);
      if (!Number.isNaN(code)) out += String.fromCharCode(code);
    }
    return out;
  }

  let out = '';
  for (let i = 0; i + 1 < clean.length; i += 2) {
    const code = parseInt(clean.slice(i, i + 2), 16);
    if (!Number.isNaN(code) && code >= 32) out += String.fromCharCode(code);
  }
  return out;
}

function extractInfoField(rawPdf: string, fieldName: string): string | undefined {
  const literalRegex = new RegExp(`/${fieldName}\\s*\\(([^)]*)\\)`);
  const literalMatch = rawPdf.match(literalRegex);
  if (literalMatch && literalMatch[1]) {
    const value = decodePdfLiteralString(literalMatch[1]).trim();
    if (value) return value;
  }

  const hexRegex = new RegExp(`/${fieldName}\\s*<([0-9A-Fa-f\\s]+)>`);
  const hexMatch = rawPdf.match(hexRegex);
  if (hexMatch && hexMatch[1]) {
    const value = decodePdfHexString(hexMatch[1]).trim();
    if (value) return value;
  }

  return undefined;
}

function extractTextFromPdfStream(streamBody: string): string {
  const lines: string[] = [];
  const btBlocks = streamBody.match(/BT[\s\S]*?ET/g);
  if (!btBlocks) return '';

  for (const block of btBlocks) {
    const parts: string[] = [];
    // Handle (text) Tj and [(text) -20 (text)] TJ
    const tjRegex = /\((?:\\.|[^\\)])*\)\s*Tj|\[((?:\\.|[^\]])*)\]\s*TJ/g;
    let m: RegExpExecArray | null;
    while ((m = tjRegex.exec(block)) !== null) {
      if (m[1] !== undefined) {
        const innerStrings = m[1].match(/\((?:\\.|[^\\)])*\)/g) ?? [];
        const joined = innerStrings
          .map((s) => decodePdfLiteralString(s.slice(1, -1)))
          .join('');
        if (joined.trim()) parts.push(joined);
      } else {
        const strMatch = m[0].match(/\(((?:\\.|[^\\)])*)\)/);
        if (strMatch) {
          const decoded = decodePdfLiteralString(strMatch[1]);
          if (decoded.trim()) parts.push(decoded);
        }
      }
    }
    if (parts.length > 0) {
      lines.push(parts.join(' '));
    }
  }

  return lines.join('\n').trim();
}

export function parsePdfBook(
  bytes: Uint8Array,
  fileName: string,
  prebuiltPages?: PdfPageData[]
): ParsedPdfResult {
  const rawPdf = bytesToLatin1(bytes);
  const fallbackTitle = fileName.replace(/\.[^/.]+$/, '').trim() || 'PDF 文档';
  const title = extractInfoField(rawPdf, 'Title') || fallbackTitle;
  const author = extractInfoField(rawPdf, 'Author') || 'PDF 文档';

  let pdfPages: PdfPageData[] = [];

  if (prebuiltPages && prebuiltPages.length > 0) {
    pdfPages = prebuiltPages;
  } else {
    const pageMatches = rawPdf.match(/\/Type\s*\/Page\b(?!s)/g);
    const detectedPageCount = pageMatches ? pageMatches.length : 1;

    const extractedStreams: string[] = [];
    const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
    let match: RegExpExecArray | null;
    while ((match = streamRegex.exec(rawPdf)) !== null) {
      const text = extractTextFromPdfStream(match[1]);
      if (text) extractedStreams.push(text);
    }

    const totalPages = Math.max(detectedPageCount, extractedStreams.length, 1);
    for (let i = 0; i < totalPages; i += 1) {
      const pageText =
        extractedStreams[i] ||
        `第 ${i + 1} 页（该页为版式或压缩流内容，可在上方切换至“原版 PDF 视图”缩放浏览）`;
      pdfPages.push({
        pageNumber: i + 1,
        text: pageText,
      });
    }
  }

  const chapters: Chapter[] = pdfPages.map((page, idx) => {
    const paragraphs = page.text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    const blocks: ContentBlock[] = [
      { type: 'heading', level: 2, text: `第 ${page.pageNumber} 页` },
      ...paragraphs.map((text): ContentBlock => ({ type: 'paragraph', text })),
    ];
    const plainText = paragraphs.join('\n');
    return {
      id: `pdf-p-${idx}`,
      index: idx,
      title: `第 ${page.pageNumber} 页`,
      blocks,
      plainText,
      wordCount: countReadableWords(plainText),
    };
  });

  const totalWords = chapters.reduce((sum, ch) => sum + ch.wordCount, 0);

  return {
    title,
    author,
    chapters,
    totalWords,
    pdfBase64: bytesToBase64(bytes),
    pdfPages,
  };
}

function escapePdfAscii(str: string): string {
  return str.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a real, spec-compliant multi-page PDF 1.4 document for built-in preview & tests.
 */
export function buildMinimalPdfBytes(
  title: string,
  author: string,
  pagesLines: string[][]
): Uint8Array {
  const objects: string[] = [];

  // 1: Catalog, 2: Pages, 3: Font
  const pageObjStart = 4;
  const kidsRefs: string[] = [];

  for (let i = 0; i < pagesLines.length; i += 1) {
    kidsRefs.push(`${pageObjStart + i * 2} 0 R`);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${kidsRefs.join(' ')}] /Count ${pagesLines.length} >>\nendobj\n`
  );
  objects.push(
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`
  );

  for (let i = 0; i < pagesLines.length; i += 1) {
    const pageObjId = pageObjStart + i * 2;
    const contentObjId = pageObjId + 1;
    const lines = pagesLines[i];

    const streamOps: string[] = ['BT', '/F1 18 Tf', '56 760 Td'];
    lines.forEach((line, lineIdx) => {
      if (lineIdx === 0) {
        streamOps.push(`(${escapePdfAscii(line)}) Tj`);
        streamOps.push('/F1 12 Tf');
        streamOps.push('0 -30 Td');
      } else {
        streamOps.push(`(${escapePdfAscii(line)}) Tj`);
        streamOps.push('0 -20 Td');
      }
    });
    streamOps.push('ET');
    const streamContent = streamOps.join('\n');

    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`
    );
  }

  const infoObjId = pageObjStart + pagesLines.length * 2;
  objects.push(
    `${infoObjId} 0 obj\n<< /Title (${escapePdfAscii(title)}) /Author (${escapePdfAscii(author)}) >>\nendobj\n`
  );

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${infoObjId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  const out = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) {
    out[i] = pdf.charCodeAt(i) & 0xff;
  }
  return out;
}
