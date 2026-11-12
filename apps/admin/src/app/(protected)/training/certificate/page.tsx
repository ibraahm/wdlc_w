import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiGetCertificateConfig } from '@/features/training/api';
import CertificateDesigner from '@/features/training/CertificateDesigner';
import { canOpen, paths } from '@/lib/routes';

export default async function CertificatePage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.trainingCertificate)) return <AccessDenied user={user} />;
  const { data: config, error } = await load(apiGetCertificateConfig);

  return (
    <div className="space-y-6">
      <PageHeader title="Completion Certificate">
        Upload the World Direct Link certificate artwork and position the learner&apos;s name, course, details and
        certificate ID on it. Leave the template empty to use the built-in design.
      </PageHeader>
      <ErrorBox>{error}</ErrorBox>
      {config && <CertificateDesigner initial={config} />}
    </div>
  );
}
