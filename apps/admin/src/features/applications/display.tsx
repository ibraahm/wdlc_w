// How an agent application's answers are worded wherever they are shown: the
// applications queue and the due-diligence file that grows out of it.
import type { AgentApplication } from './types';

type MaybeApplication = AgentApplication | null | undefined;

export function fullName(a: MaybeApplication): string {
  return a ? `${a.firstName} ${a.lastName}`.trim() : '';
}

export function businessName(a: AgentApplication): string {
  return a.company?.trim() || fullName(a);
}

export function addressLine(a: MaybeApplication): string {
  if (!a) return '';
  return [
    a.businessStreet,
    [a.businessCity, a.businessState, a.businessZip].filter(Boolean).join(', '),
    a.businessCountry,
  ].filter(Boolean).join(' - ');
}

/** A pick-list answer, or what the applicant typed when they picked "Other". */
export function choice(value?: string | null, other?: string | null) {
  return value === 'Other' ? other : value;
}

export function yesNo(value?: boolean, detail?: string | null): string {
  if (!value) return 'No';
  return detail ? `Yes - ${detail}` : 'Yes';
}

export function signatureLine(a: MaybeApplication): string | null {
  if (!a?.signatureName) return null;
  return [a.signatureName, a.signatureTitle].filter(Boolean).join(' - ');
}

/** One labelled answer; renders nothing when the answer is blank. */
export function Detail({ label, value, wide = false }: { label: string; value?: string | null; wide?: boolean }) {
  const text = value?.trim();
  if (!text) return null;
  return (
    <div className={`rounded-lg border border-gray-200 bg-white px-3 py-2 ${wide ? 'md:col-span-2 xl:col-span-3' : ''}`}>
      <dt className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">{label}</dt>
      <dd className="mt-1 text-sm text-gray-800 whitespace-pre-wrap">{text}</dd>
    </div>
  );
}
