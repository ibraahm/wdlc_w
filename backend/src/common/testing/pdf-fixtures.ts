import { inflateSync } from 'zlib';

/** A 1x1 RGB PNG that pdfkit can embed, for exercising logo / template image code paths. */
export const PNG_1x1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPglrcCAACdAGUy958pAAAAAElFTkSuQmCC',
  'base64',
);

/** Whether a PDF has an image embedded in it. */
export const hasImage = (pdf: Buffer): boolean => pdf.toString('latin1').includes('/Subtype /Image');

/**
 * The text drawn on a PDF produced by pdfkit with its built-in fonts, one line
 * per `text()` run. pdfkit deflates each content stream and writes a run as
 * hex-encoded WinAnsi chunks in a `[...] TJ` array (split wherever it kerns).
 */
export function pdfText(pdf: Buffer): string[] {
  const raw = pdf.toString('latin1');
  const lines: string[] = [];
  for (const [, body] of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
    let content: string;
    try {
      content = inflateSync(Buffer.from(body, 'latin1')).toString('latin1');
    } catch {
      continue; // an image or font stream, not page content
    }
    for (const [, run] of content.matchAll(/\[([^\]]*)\]\s*TJ/g)) {
      const hex = [...run.matchAll(/<([0-9a-fA-F]*)>/g)].map(([, h]) => h).join('');
      lines.push(Buffer.from(hex, 'hex').toString('latin1'));
    }
  }
  return lines;
}
