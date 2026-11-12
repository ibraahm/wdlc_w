import PDFDocument from 'pdfkit';

/** Brand colours shared by every generated PDF. */
export const NAVY = '#0f2742';
export const GOLD = '#c8960c';

/** Builds a PDF in memory: `draw` lays the document out, and the bytes are returned once it is finished. */
export function renderPdf(options: PDFKit.PDFDocumentOptions, draw: (doc: PDFKit.PDFDocument) => void): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument(options);
    const chunks: Buffer[] = [];
    doc.on('data', (c) => chunks.push(Buffer.from(c)));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    draw(doc);
    doc.end();
  });
}

/** Draws an uploaded image; an unreadable one is skipped (returns false) rather than failing the document. */
export function drawImage(doc: PDFKit.PDFDocument, image: Buffer, x: number, y: number, options: PDFKit.Mixins.ImageOption): boolean {
  try {
    doc.image(image, x, y, options);
    return true;
  } catch {
    return false;
  }
}

const NONE = '—';

/** "January 5, 2026", in the server's time zone. */
export const longDate = (d?: Date | null): string =>
  d ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : NONE;

/** "Jan 5, 2026", in the server's time zone. */
export const shortDate = (d?: Date | null): string =>
  d ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : NONE;

/** "Jan 5, 2026" in UTC, for stored date-only values, which would otherwise drift a day. */
export const shortDateUtc = (d?: Date | null): string =>
  d ? d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }) : NONE;

/** "Jan 5, 2026, 03:04 PM", in the server's time zone. */
export const shortDateTime = (d: Date): string =>
  d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

/** "January 5, 2026 at 03:04 PM EST" - the form used next to signatures. */
export const longDateTimeWithZone = (d?: Date | null): string =>
  d
    ? d.toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })
    : NONE;
