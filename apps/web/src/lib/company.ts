// Company facts: legal name, NMLS number, address, phone numbers and email.
// Pages take numbers and contact details from here; the brand name also
// appears as plain words in page copy and titles.

import { formatDate } from './format';

/** The date the company was incorporated: the one value every founding date and "since" year is read from. */
const FOUNDED = '1999-11-02';
const FOUNDED_YEAR = FOUNDED.slice(0, 4);

export const company = {
  legalName: 'World Direct Link, Corp.',
  shortName: 'World Direct Link',
  tagline: `Sending Money Home Since ${FOUNDED_YEAR}`,
  nmls: '1119263',
  founded: FOUNDED,
  foundedYear: FOUNDED_YEAR,
  foundedDisplay: formatDate(FOUNDED),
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

// Public NMLS Consumer Access record - the one place anyone can verify our license.
export const NMLS_RECORD_URL = `https://www.nmlsconsumeraccess.org/EntityDetails.aspx/COMPANY/${company.nmls}`;
