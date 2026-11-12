import { apiListAgents, apiListCourses } from './api';

export type CourseOption = { id: string; title: string };
export type AgentOption = { id: string; name: string; email: string };

/** The courses and portal users an assignment or exception can be aimed at. */
export async function loadTargets(): Promise<{ courses: CourseOption[]; agents: AgentOption[] }> {
  const [courses, agents] = await Promise.all([apiListCourses(), apiListAgents()]);
  return {
    courses: courses.map((c) => ({ id: c.id, title: c.title })),
    agents: agents.map((a) => ({ id: a.id, name: `${a.firstName} ${a.lastName}`, email: a.email })),
  };
}
