/** A valid 1x1 PNG, for exercising logo / template image code paths. */
export const PNG_1x1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

export function isPdf(buf: Buffer): boolean {
  return buf.length > 0 && buf.subarray(0, 5).toString('latin1') === '%PDF-';
}
