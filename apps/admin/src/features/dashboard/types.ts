export type DashboardSummary = {
  applications: { total: number; new: number; reviewing: number; approved: number; rejected: number; pending: number };
  pipeline: { application: number; underReview: number; ddInProgress: number; active: number; suspended: number; terminated: number };
  branches: { active: number; staff: number; principals: number; tellers: number };
  dd: { expired: number; expiring: number; missing: number; reviewsDue: number };
  tellerApplicationsPending: number;
  submissionsOpen: number;
};

export type SearchResult = {
  type: 'Application' | 'DD file' | 'Branch staff' | 'Teller app';
  id: string;
  title: string;
  subtitle: string;
  badge: string;
};
