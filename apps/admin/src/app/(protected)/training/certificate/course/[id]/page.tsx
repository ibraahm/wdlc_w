import Link from 'next/link';
import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox } from '@/components/page';
import { apiGetCourseCertConfig, apiGetCourse } from '@/features/training/api';
import CertificateDesigner from '@/features/training/CertificateDesigner';
import { NoCertificateAccess } from '@/features/training/NoCertificateAccess';
import { paths } from '@/lib/routes';

export default async function CourseCertificatePage({ params }: { params: { id: string } }) {
  const { user } = await requireSession();
  if (!can(user, 'editCertificates')) return <NoCertificateAccess />;
  const [{ data: config, error }, { data: course }] = await Promise.all([
    load(() => apiGetCourseCertConfig(params.id)),
    load(() => apiGetCourse(params.id)),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href={paths.trainingCourses} className="text-sm text-gray-500 hover:text-gray-800">← Courses</Link>
        <h1 className="admin-page-title mt-1">Course Certificate{course ? ` — ${course.title}` : ''}</h1>
        <p className="admin-page-sub">
          Set a certificate specific to this course. When saved, it overrides the global default for this course only.
          Use <Link href={paths.trainingCertificate} className="underline">the global certificate</Link> to change the default for every course.
        </p>
      </div>
      <ErrorBox>{error}</ErrorBox>
      {config && (
        <CertificateDesigner
          initial={{ templateImage: config.templateImage, layout: config.layout }}
          scope="course"
          courseId={params.id}
          hasOverride={config.hasOverride}
        />
      )}
    </div>
  );
}
