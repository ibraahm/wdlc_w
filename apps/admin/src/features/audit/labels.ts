// Human-readable names for audit-log action codes, shared by the dashboard
// activity feed. Unmapped codes are humanized
// ("admin.user.role.change" → "Admin user role change") rather than shown raw.
const ACTION_LABEL: Record<string, string> = {
  'setting.set': 'Changed setting',
  'admin.login.success': 'Signed in',
  'admin.user.create': 'Created admin user',
  'page.create': 'Created page',
  'page.update': 'Changed page settings',
  'page.saveDraft': 'Saved page draft',
  'page.discardDraft': 'Discarded page draft',
  'page.publish': 'Published page',
  'page.schedule': 'Scheduled page',
  'page.unpublish': 'Took page off the site',
  'page.trash': 'Moved page to trash',
  'page.restore': 'Restored page from trash',
  'page.delete': 'Deleted page',
  'page.reset': 'Reset page to its original design',
  // Written by the agent applications, due-diligence and branch screens while
  // they existed; kept so those entries stay readable.
  'agent.application.status.change': 'Application status changed',
  'agent.dd.file.create': 'Opened DD file',
  'agent.dd.stage.change': 'DD stage changed',
  'agent.dd.branch_code.set': 'Branch code assigned',
  'agent.dd.risk.change': 'Risk rating changed',
  'agent.dd.review.record': 'Compliance review recorded',
  'agent.dd.document.update': 'Checklist document updated',
  'agent.branch_user.recorded': 'Principal added to branch roster',
  'agent.branch_user.relinked': 'Principal moved to branch roster',
  'teller.branch_user.recorded': 'Teller added to branch roster',
  // Written while the agent portal existed; kept so those entries stay readable.
  'agent.portal.provisioned': 'Portal account issued',
  'agent.portal.relinked': 'Portal account re-linked',
  'agent.portal.verify_activate': 'Portal account verified and activated',
  'agent.portal.password_generated': 'Portal password generated',
  'teller.portal.provisioned': 'Teller portal account issued',
  'agent.login.success': 'Agent signed in',
  'training.course.create': 'Created course',
  'training.course.update': 'Updated course',
  'training.quiz.submit': 'Quiz submitted',
};

export function actionLabel(action: string): string {
  if (ACTION_LABEL[action]) return ACTION_LABEL[action];
  const words = action.replace(/[._]/g, ' ').replace(/\bdd\b/g, 'DD').replace(/\bmfa\b/g, 'MFA').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

type Actor = {
  admin?: { email: string } | null;
  agent?: { email: string; firstName: string; lastName: string } | null;
};

export function auditActor(entry: Actor): string {
  if (entry.admin?.email) return entry.admin.email;
  if (entry.agent) return `${entry.agent.firstName} ${entry.agent.lastName}`.trim() || entry.agent.email;
  return 'system';
}
