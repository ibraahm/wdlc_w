// Dynamic values: facts the site already holds in one place (company details,
// the licence count), written into page text as {{name}} so a page never
// repeats a number that can change. The public site supplies the values
// (apps/web/src/lib/page-tokens.ts); the console lists these for the editor.

export const PAGE_TOKENS = [
  { name: 'company.legalName', label: 'Company legal name', sample: 'World Direct Link, Corp.' },
  { name: 'company.shortName', label: 'Company short name', sample: 'World Direct Link' },
  { name: 'company.tagline', label: 'Tagline', sample: 'Sending Money Home Since 1999' },
  { name: 'company.nmls', label: 'NMLS ID', sample: '1119263' },
  { name: 'company.nmlsUrl', label: 'NMLS record link', sample: 'https://www.nmlsconsumeraccess.org/…' },
  { name: 'company.foundedYear', label: 'Year founded', sample: '1999' },
  { name: 'company.foundedDate', label: 'Date founded', sample: 'November 2, 1999' },
  { name: 'company.foundedState', label: 'State founded in', sample: 'Georgia' },
  { name: 'company.addressLine', label: 'Street address', sample: '5405 Memorial Drive, Suite A104' },
  { name: 'company.city', label: 'City', sample: 'Stone Mountain' },
  { name: 'company.state', label: 'State', sample: 'GA' },
  { name: 'company.zip', label: 'ZIP code', sample: '30083' },
  { name: 'company.address', label: 'Full address on one line', sample: '5405 Memorial Drive, Suite A104, Stone Mountain, GA 30083' },
  { name: 'company.tollFree', label: 'Toll-free phone', sample: '800-939-7185' },
  { name: 'company.phone', label: 'Office phone', sample: '404-909-8197' },
  { name: 'company.fax', label: 'Fax', sample: '404-297-4321' },
  { name: 'company.complianceFax', label: 'Compliance fax', sample: '404-751-2809' },
  { name: 'company.email', label: 'Main email', sample: 'info@worlddirectlink.com' },
  { name: 'company.emailGeneral', label: 'General email', sample: 'info@worlddirectlink.com' },
  { name: 'company.emailCompliance', label: 'Compliance email', sample: 'support@worlddirectlink.com' },
  { name: 'company.emailLawEnforcement', label: 'Law enforcement email', sample: 'wdlc@worlddirectlink.com' },
  { name: 'company.emailClaims', label: 'Claims email', sample: 'support@worlddirectlink.com' },
  { name: 'company.emailReturns', label: 'Returned checks email', sample: 'support@worlddirectlink.com' },
  { name: 'licenses.count', label: 'Number of licensed jurisdictions', sample: '24' },
  { name: 'licenses.homeStateSince', label: 'Home-state licence date', sample: 'Dec 24, 2003' },
  { name: 'page.effectiveDate', label: "This page's effective date", sample: 'June 20, 2026' },
  { name: 'date.year', label: 'The current year', sample: '2027' },
] as const;

export type PageTokenName = (typeof PAGE_TOKENS)[number]['name'];
export type PageTokenValues = Record<PageTokenName, string>;

const TOKEN = /\{\{\s*([a-zA-Z][a-zA-Z.]*)\s*\}\}/g;

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Replaces each {{name}} with its value; a name that is not a dynamic value is
 * left as typed, so the mistake shows on the page. With `html`, values are
 * escaped for use inside markup.
 */
export function fillTokens(text: string, values: Partial<Record<string, string>>, { html = false } = {}): string {
  if (!text.includes('{{')) return text;
  return text.replace(TOKEN, (whole, name: string) => {
    const value = values[name];
    return value === undefined ? whole : html ? escapeHtml(value) : value;
  });
}

/** The dynamic-value names a text uses, known or not. */
export function tokensIn(text: string): string[] {
  return Array.from(text.matchAll(TOKEN), (m) => m[1]);
}
