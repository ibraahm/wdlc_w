// Consistent Dropbox folder/file names for DD evidence, derived from the DD
// file being viewed — staff copy the suggested name instead of inventing one,
// so every agent's folder reads: BRANCHCODE - Agent Name - Address, and every
// document inside it: BRANCHCODE - Agent Name - Item - YYYY-MM-DD.

// Short, filename-friendly names per catalog item (codes r0..r18). Unknown
// codes fall back to the sanitized label.
const SHORT_LABEL: Record<string, string> = {
  r0: 'Signed Application',
  r1: 'Business License',
  r2: 'Agent Agreement',
  r3: 'EIN',
  r4: 'Proof of Premises',
  r5: 'Government ID',
  r6: 'OFAC Screening',
  r7: 'Adverse Media',
  r8: 'Background & Credit',
  r9: 'BSA Training Initial',
  r10: 'AML Acknowledgement',
  r11: 'Volume Form',
  r12: 'BSA Training Annual',
  r13: 'AML Renewal',
  r14: 'OFAC Re-screen',
  r15: 'Location Verification',
  r16: 'Visit Report',
  r17: 'Credit Review',
  r18: 'Annual Review',
};

// Strip characters that are illegal or awkward in folder/file names and
// collapse whitespace. Keeps letters, digits, spaces, and , . & # ' -
function cleanSegment(value?: string | null): string {
  if (!value) return '';
  return value
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function join(segments: Array<string | null | undefined>): string {
  return segments.map(cleanSegment).filter(Boolean).join(' - ');
}

/** Folder for the whole agent: "BRANCH - Agent Name - Street, City ST". */
export function ddFolderName(file: {
  branchCode?: string | null;
  agentName: string;
  street?: string | null;
  city?: string | null;
  state?: string | null;
}): string {
  const place = [file.street, [file.city, file.state].filter(Boolean).join(' ')]
    .map(cleanSegment)
    .filter(Boolean)
    .join(', ');
  return join([file.branchCode?.toUpperCase(), file.agentName, place]);
}

/**
 * File name for one checklist item: "BRANCH - Agent Name - Item - YYYY-MM-DD".
 * `date` is the item's entered received/expiry date; pass null for undated
 * (NONE-basis) items to omit the date segment.
 */
export function ddDocFileName(opts: {
  branchCode?: string | null;
  agentName: string;
  code: string;
  label: string;
  date?: string | null; // YYYY-MM-DD
}): string {
  const item = SHORT_LABEL[opts.code] ?? cleanSegment(opts.label.replace(/\(.*?\)/g, ''));
  return join([opts.branchCode?.toUpperCase(), opts.agentName, item, opts.date]);
}
