import { can } from '@/lib/permissions';
import { load, requireSession } from '@/lib/page';
import { ErrorBox, PageHeader } from '@/components/page';
import { apiListCourses } from '@/features/training/api';
import CoursesManager from '@/features/training/CoursesManager';

export default async function CoursesPage() {
  const { user } = await requireSession();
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
