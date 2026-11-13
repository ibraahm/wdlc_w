// How an application is summarised in the review queue: its status styling,
// how complete the submission is, and what a reviewer should look at.
import type { AgentApplication } from '@/features/applications/types';

export const STATUSES = ['NEW', 'REVIEWING', 'APPROVED', 'REJECTED'] as const;

export function statusClasses(status: string): string {
  switch (status) {
    case 'APPROVED': return 'bg-green-100 text-green-800 border-green-200';
    case 'REVIEWING': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    case 'REJECTED': return 'bg-red-100 text-red-800 border-red-200';
    default: return 'bg-blue-100 text-blue-800 border-blue-200';
  }
}

export function completeness(a: AgentApplication) {
  const required = [
    a.firstName,
    a.lastName,
    a.businessStreet,
    a.businessCountry,
    a.businessCity,
    a.businessZip,
    a.businessPhone,
    a.email,
    a.productsOffered,
    a.signatureName,
    a.signatureConsent ? 'accepted' : '',
  ];
  const complete = required.filter((item) => !!String(item ?? '').trim()).length;
  return Math.round((complete / required.length) * 100);
}

export function reviewFlags(a: AgentApplication) {
  const flags: string[] = [];
  if (a.status === 'NEW') flags.push('Needs triage');
  if (a.declinedBefore) flags.push('Prior decline');
  if (a.currentlyProvides) flags.push('Existing provider');
  if (a.providedPast) flags.push('Prior provider history');
  const locations = Number.parseInt(a.totalLocations ?? '', 10);
  if (Number.isFinite(locations) && locations > 1) flags.push(`${locations} locations`);
  if (a.applicantType !== 'INDIVIDUAL' && !a.company?.trim()) flags.push('Company missing');
  return flags;
}
