-- Drops the tables of the retired agent-network features: agent and teller
-- applications, due diligence and signature tracking, regional offices, agent
-- requests, risk assessments, the training/LMS set, CMS pages, partners, the
-- network-country list, visit analytics, and the agent portal's own sessions.
-- Nothing has read or written any of them since those features were removed;
-- the matching models are gone from schema.prisma.
--
-- ON AN EXISTING SERVER THIS MIGRATION IS NOT MEANT TO RUN. Its tables still
-- hold records there, so it is recorded as applied by hand instead:
--
--   cd backend && npx prisma migrate resolve --applied 20261204000023_drop_retired_agent_network_tables
--
-- See "Retiring the agent-network tables" in deploy/DEPLOYMENT.md. wdlc_migrate
-- in deploy/lib/steps.sh refuses to deploy until that is done, so a deploy
-- cannot drop the data by accident.
--
-- On a fresh database (CI, a new dev box, a new install) it runs normally,
-- right after the earlier migrations created the tables, which is what keeps
-- schema.prisma, the migration history and a rebuilt database in agreement.
--
-- CASCADE covers the foreign keys these tables hold on each other; no surviving
-- table references any of them. IF EXISTS so the migration is also correct
-- against a database where they were already dropped by hand.
DROP TABLE IF EXISTS
  "AgentApplication",
  "AgentDDFile",
  "DDSignatureDoc",
  "RegionalOffice",
  "AgentRequest",
  "AgentRequestMessage",
  "RiskAssessment",
  "AgentDocument",
  "TellerApplication",
  "Course",
  "CourseVersion",
  "CourseSection",
  "Lesson",
  "LessonProgress",
  "CourseCompletion",
  "Resource",
  "ResourceAck",
  "TrainingAssignment",
  "TrainingException",
  "PolicyAcknowledgment",
  "Page",
  "Partner",
  "NetworkCountry",
  "VisitEvent",
  "AgentRefreshToken",
  "AgentLoginHistory"
CASCADE;
