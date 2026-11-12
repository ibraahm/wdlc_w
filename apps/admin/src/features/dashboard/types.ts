export type DashboardSummary = {
  applications: { total: number; new: number; reviewing: number; approved: number; rejected: number; pending: number };
  pipeline: { application: number; underReview: number; ddInProgress: number; active: number; suspended: number; terminated: number };
  branches: { active: number; portalUsers: number; principals: number; tellers: number; unverifiedUsers: number };
  dd: { expired: number; expiring: number; missing: number; reviewsDue: number };
  tellerApplicationsPending: number;
  submissionsOpen: number;
};

export type SearchResult = {
  type: 'Application' | 'DD file' | 'Portal user' | 'Teller app';
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  href: string;
};
