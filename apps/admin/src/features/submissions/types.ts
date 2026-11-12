export type SubmissionMessage = {
  id: string;
  kind: 'REPLY' | 'NOTE';
  body: string;
  toEmail?: string | null;
  authorName?: string | null;
  emailError?: string | null;
  createdAt: string;
};

export type WebsiteSubmission = {
  id: string;
  status: string;
  assignee?: string | null;
  data: Record<string, unknown>;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  messages?: SubmissionMessage[];
};

export type SubmissionRow = { form: { id: string; name: string }; submission: WebsiteSubmission };

export type { SubmissionsView as InboxView } from '@/lib/routes';
