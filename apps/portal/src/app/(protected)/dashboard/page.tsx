import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { apiCourses, type CourseSummary } from '@/lib/api';
import DashboardClient from './DashboardClient';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect('/login');

  let courses: CourseSummary[] = [];
  let coursesUnavailable = false;
  try {
    courses = await apiCourses(session.accessToken);
  } catch {
    // Show an honest "temporarily unavailable" notice instead of an empty
    // dashboard that reads as "you have no training".
    coursesUnavailable = true;
  }

  return <DashboardClient agent={session.agent} courses={courses} coursesUnavailable={coursesUnavailable} />;
}

