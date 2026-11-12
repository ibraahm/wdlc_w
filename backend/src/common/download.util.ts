import type { Response } from 'express';

export const PDF = 'application/pdf';
export const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
export const CSV = 'text/csv; charset=utf-8';

/** Sends `body` as a file: a download by default, or shown in the browser when `inline`. */
export function sendFile(
  res: Response,
  file: { body: Buffer | string; filename: string; contentType: string; inline?: boolean },
): void {
  res.set({
    'Content-Type': file.contentType,
    'Content-Disposition': `${file.inline ? 'inline' : 'attachment'}; filename="${file.filename}"`,
    ...(Buffer.isBuffer(file.body) ? { 'Content-Length': file.body.length } : {}),
  });
  res.end(file.body);
}
