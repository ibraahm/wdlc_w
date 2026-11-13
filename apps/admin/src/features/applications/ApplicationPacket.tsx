'use client';

import Link from 'next/link';
import type { AgentApplication } from '@/features/applications/types';
import { formatDateTime } from '@/lib/format';
import { Detail, addressLine, choice, fullName, signatureLine, yesNo } from '@/features/applications/display';
import { ddFilePath } from '@/lib/routes';
import { EditableComments, VolumeLocationsDetail } from '@/features/applications/ApplicationDetailEditors';

/** The full submission, shown when a queue card is expanded. */
export default function ApplicationPacket({ a, canEdit }: { a: AgentApplication; canEdit: boolean }) {
  return (
    <div className="border-t border-gray-200 bg-gray-50 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-gray-900">Full application packet</h4>
          <p className="text-xs text-gray-400">Received {formatDateTime(a.createdAt)}</p>
        </div>
        {a.ddFile && (
          <Link href={ddFilePath(a.ddFile.id)} className="rounded-lg bg-navy px-3 py-2 text-xs font-semibold text-white hover:opacity-90">
            Continue DD file
          </Link>
        )}
      </div>

      <dl className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <Detail label="Owner / principal" value={fullName(a)} />
        <Detail label="Business name" value={a.company} />
        <Detail label="Applicant type" value={a.applicantType === 'INDIVIDUAL' ? 'Individual' : 'Business'} />
        <Detail label="Email" value={a.email} />
        <Detail label="Phone" value={a.businessPhone} />
        <Detail label="Business address" value={addressLine(a)} />
        <Detail label="Business type" value={choice(a.businessType, a.businessTypeOther)} />
        <Detail label="Products to offer" value={a.productsOffered} />
        <Detail label="How they found us" value={choice(a.howFound, a.howFoundOther)} />
        <Detail label="Currently offers money services" value={yesNo(a.currentlyProvides, a.currentProvider)} />
        <Detail label="Previously offered money services" value={yesNo(a.providedPast, a.pastProvider)} />
        <Detail label="Declined before" value={yesNo(a.declinedBefore, a.declinedExplain)} />
        <Detail label="Preferred language" value={choice(a.preferredLanguage, a.preferredLanguageOther)} />
        <VolumeLocationsDetail a={a} canEdit={canEdit} />
        <Detail label="Electronic signature" value={signatureLine(a)} />
        <Detail label="Signature accepted" value={formatDateTime(a.signatureAcceptedAt)} />
        <Detail label="Signer IP" value={a.signatureIp} />
        <Detail label="Signer user agent" value={a.signatureUserAgent} />
      </dl>
      <div className="mt-3">
        <EditableComments a={a} canEdit={canEdit} />
      </div>
    </div>
  );
}
