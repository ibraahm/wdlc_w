export type DashboardSummary = {
  submissions: { open: number };
  news: { drafts: number; published: number };
  locations: { active: number; inactive: number };
  visits: { last7Days: number };
};
