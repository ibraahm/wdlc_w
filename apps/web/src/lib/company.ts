// Company facts: legal name, NMLS number, address, phone numbers and email.
// Pages take numbers and contact details from here; the brand name also
// appears as plain words in page copy and titles.

import { formatDate } from './format';

export const company = {
  legalName: 'World Direct Link, Corp.',
  shortName: 'World Direct Link',
  tagline: 'Sending Money Home Since 1999',
  nmls: '1119263',
  founded: '1999-11-02',
  foundedDisplay: formatDate('1999-11-02'),
  foundedState: 'Georgia',
  address: {
    line1: '5405 Memorial Drive, Suite A104',
    city: 'Stone Mountain',
    state: 'GA',
    zip: '30083',
  },
  tollFree: '800-939-7185',
  phone: '404-909-8197',
  fax: '404-297-4321',
  email: 'info@worlddirectlink.com',
  emails: {
    general: 'info@worlddirectlink.com',
    compliance: 'support@worlddirectlink.com',
    lawEnforcement: 'wdlc@worlddirectlink.com',
    claims: 'support@worlddirectlink.com',
    returns: 'support@worlddirectlink.com',
  },
  complianceFax: '404-751-2809',
} as const;

// Titles carry the brand exactly once: the root layout sets no title template,
// so a title that already includes the brand is used as-is and one that doesn't
// (an admin-authored CMS title, say) gets the suffix.
export function pageTitle(raw: string): string {
  return raw.includes(company.shortName) ? raw : `${raw} | ${company.shortName}`;
}

// Public NMLS Consumer Access record - the one place anyone can verify our license.
export const NMLS_RECORD_URL = `https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/${company.nmls}`;
