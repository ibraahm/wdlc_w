interface ApplicantName {
  company?: string | null;
  firstName: string;
  lastName: string;
}

interface ApplicantAddress {
  businessStreet?: string | null;
  businessCity?: string | null;
  businessState?: string | null;
  businessZip?: string | null;
  businessCountry?: string | null;
}

export const applicantContactName = (a: ApplicantName): string => `${a.firstName} ${a.lastName}`.trim();

/** What the agent is called on its DD file and documents: the business name, else the person. */
export const applicantDisplayName = (a: ApplicantName): string => a.company?.trim() || applicantContactName(a);

export const applicantEntityType = (a: { applicantType: string }): 'INDIVIDUAL' | 'BUSINESS' =>
  a.applicantType === 'INDIVIDUAL' ? 'INDIVIDUAL' : 'BUSINESS';

/** One-line business address: "street · city, state, zip · country". */
export const applicantAddress = (a: ApplicantAddress): string =>
  [a.businessStreet, [a.businessCity, a.businessState, a.businessZip].filter(Boolean).join(', '), a.businessCountry]
    .filter(Boolean)
    .join(' · ');
