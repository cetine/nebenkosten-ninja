import type { ExtractedStatement } from './parseStatementText';
import { parseStatementText } from './parseStatementText';
// Shared with the server (api/_lib/ai.ts, via statementLimits.ts): the server
// rejects statementText beyond this length, so the client must cap rawText at
// the SAME value — otherwise any text between this cap and the old, larger
// one always failed with 400 on the free OCR-AI / paid AI-extract paths.
import { MAX_STATEMENT_CHARS } from '../../api/_lib/statementLimits';

/**
 * Extracts text from a PDF entirely in the browser (pdfjs-dist, lazy-loaded)
 * and runs the statement parser. The file never leaves the device.
 */
export async function extractStatementFromPdf(file: File): Promise<ExtractedStatement> {
  const pdfjs = await import('pdfjs-dist');
  const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const data = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data }).promise;

  const pageTexts: string[] = [];
  for (let pageNum = 1; pageNum <= doc.numPages; pageNum++) {
    const page = await doc.getPage(pageNum);
    const content = await page.getTextContent();

    // Rebuild lines: group text items by their y-coordinate (transform[5])
    const rows = new Map<number, Array<{ x: number; str: string }>>();
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const y = Math.round(item.transform[5]);
      const x = item.transform[4];
      const row = rows.get(y) ?? [];
      row.push({ x, str: item.str });
      rows.set(y, row);
    }

    const lines = Array.from(rows.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([, items]) => items.sort((a, b) => a.x - b.x).map(i => i.str).join(' '));
    pageTexts.push(lines.join('\n'));
  }

  const fullText = pageTexts.join('\n');
  if (fullText.trim().length < 20) {
    throw new Error('NO_TEXT');
  }

  // Raw text is kept (capped) so the paid tier can offer AI re-extraction.
  return { ...parseStatementText(fullText), rawText: fullText.slice(0, MAX_STATEMENT_CHARS) };
}
