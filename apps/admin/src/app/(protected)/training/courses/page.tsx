import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader, AccessDenied } from '@/components/page';
import { apiListCourses } from '@/features/training/api';
import CoursesManager from '@/features/training/CoursesManager';
import { canOpen, paths } from '@/lib/routes';

export default async function CoursesPage() {
  const { user } = await requireSession();
  if (!canOpen(user, paths.trainingCourses)) return <AccessDenied user={user} />;
  const { data, error } = await load(apiListCourses);

  return (
    <div className="space-y-6">
      <PageHeader title="Course Management">
        Build training courses with quizzes for agents and tellers. Assign each course to everyone,
        to specific states, or to specific agent branches. Published courses appear in the agent portal.
      </PageHeader>
      {data ? <CoursesManager courses={data} canEditCert={can(user, 'editCertificates')} /> : <ErrorBox>{error}</ErrorBox>}
    </div>
  );
}
