export type AnalyticsSummary = {
  rangeDays: number;
  totalVisits: number;
  uniqueVisitors: number;
  byPortal: { portal: string; visits: number }[];
  topCountries: { country: string; visits: number }[];
  topPaths: { portal: string; path: string; visits: number }[];
  daily: { date: string; visits: number }[];
};
