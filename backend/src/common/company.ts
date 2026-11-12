/** The legal identity printed on every document and email the company issues. */
export const COMPANY_LEGAL_NAME = 'World Direct Link, Corp.';
export const COMPANY_NMLS = 'NMLS #1119263';

export const companyLegalLine = (separator: string): string => `${COMPANY_LEGAL_NAME}${separator}${COMPANY_NMLS}`;
