# World Direct Link - WDLC Platform

Monorepo for the **World Direct Link, Corp.** corporate website: the public site, the NestJS
API behind it, and a small internal admin console for the website's content and inbox,
used only by company employees. No money moves through this software, and agents never
sign in to it.

- Run it locally: **[SETUP.md](./SETUP.md)**
- Install on a server, deploy, operate: **[deploy/DEPLOYMENT.md](./deploy/DEPLOYMENT.md)**
- Brand and copy rules: [docs/BRAND-GUIDE.md](./docs/BRAND-GUIDE.md)
- `npm audit` triage: [docs/DEPENDENCY-AUDIT.md](./docs/DEPENDENCY-AUDIT.md)

## Repository structure

```
backend/              NestJS API (auth, CMS, public forms, agent locations, audit)
  prisma/             schema.prisma, migrations and seed
apps/
  web/                Public website (Next.js)
  admin/              Admin back-office (Next.js)
packages/
  shared/             Code and contracts both Next apps must agree on (TypeScript source, no build step)
deploy/               Server install and deploy scripts, env templates, DEPLOYMENT.md
ecosystem.config.js   PM2 process definitions for the three services
package.json          npm workspace root for apps/* and packages/*; backend/ has its own lockfile
```

## Stack

| Layer | Technology |
|-------|-----------|
| API | NestJS 10, Prisma, PostgreSQL |
| Frontends | Next.js 14 App Router, TypeScript, Tailwind CSS |
| Auth | JWT admin sessions, rotating refresh tokens in httpOnly cookies, bcrypt, mandatory authenticator-app 2FA |
| Email | SMTP, or SendGrid when SMTP is not configured; logged to the console when neither is |
| Spreadsheets | `exceljs` (agent location import) |
| Bot protection | Server-signed math challenge on logins and public forms; `@nestjs/throttler` rate limits |
| Processes | PM2 behind nginx |

## How the pieces fit

- **The API** listens on loopback only, under the `/api` prefix. It is never exposed to the
  internet.
- **The public website** has two halves: the customer site under `/us` (send money, find an
  agent, become an agent, support, legal) and the corporate site under `/company` (about,
  compliance, licenses, news). `/` and every pre-split URL redirect to their new home; the
  rules are in `apps/web/next.config.mjs`, as are the redirects for pages that were
  removed. Pages, their titles and descriptions, and the list of payout countries
  (`apps/web/src/lib/network-countries.ts`) are written in code; the site reads the
  customer menus, site settings, news, agent locations and the agent application's option
  lists from the API.
- **Browsers never call the API.** Pages fetch it server-side, and forms post to the web
  app's own `/api/*` route handlers, which forward to the API with the visitor's IP.
- **The admin** calls the API server-side (server components, server actions, middleware). It
  covers an overview dashboard, the form submissions inbox, news, the agent locations on
  the public map (including spreadsheet import), menus, site settings, admin users and the
  audit log. Agent applications sent from the website arrive in the submissions inbox like
  any other form (form `agent-application`).
  Settings -> Website also carries the two switches that change what visitors
  see at once: **announcements** (up to three notices, each a bar above the
  header and/or one centred popup) and **maintenance mode** (the public site
  answers 503 with a notice instead; the admin console and the API are
  unaffected). The maintenance notice keeps the agent application, contact,
  report-a-problem and legal pages reachable unless that is switched off too,
  and anyone holding the web app's `MAINTENANCE_PASSWORD` can unlock the site
  in their own browser from the notice.
  A saved site setting asks the website to refresh at once; news, menus and agent
  locations appear when the website's own cache expires (1-2 minutes).

## Auth

Only admins sign in. Tokens are signed with `ADMIN_JWT_SECRET`.

- **Admin** - two roles. No sign-up; admins are invited by an Administrator, who can also
  change another user's role on the Users screen. Cookies `aat` (access) and `art`
  (refresh), refreshed by the admin app's middleware.

  | Role | Stored as | Can open |
  |------|-----------|----------|
  | Administrator | `SUPER_ADMIN` | Everything below, plus Settings (Website, System), Users and the Audit Log |
  | Editor | `EDITOR` | Dashboard, Submissions, News, Agent Locations, Menus |

  The role groups live in `backend/src/auth/admin-roles.ts` and are mirrored in
  `apps/admin/src/lib/permissions.ts`; a test fails when the two disagree.
- **Retired roles.** Accounts created under the earlier, larger role list keep their stored
  role, and the API maps it: `MANAGER` and `COMPLIANCE_OFFICER` act as Editor; `AUDITOR` and
  `REGIONAL_OFFICER` have no access and cannot sign in until an Administrator gives them
  one of the two roles on the Users screen, where they are marked "Retired role — no
  access".
- **Agents** do not sign in anywhere.

## Removed features

The admin used to carry agent-network operations: reviewing agent and teller applications,
onboarding files with their document checklists and signature tracking, active agents and
their staff, regional offices, a per-agent profile page and a global search over those
records. These screens and their API routes are gone, and so are their Prisma models.
**On an existing server their database tables are left in place, with their data.** The
migration `20261204000023_drop_retired_agent_network_tables` drops the 26 tables, and is
recorded as applied by hand there rather than run — `deploy/lib/steps.sh` refuses to
deploy until that is done, so a deploy cannot drop the records. See "Retiring the
agent-network tables" in [deploy/DEPLOYMENT.md](./deploy/DEPLOYMENT.md). A database built
fresh from the migrations has no such tables, which is what keeps `schema.prisma` and the
migration history in agreement. Audit-log entries written by those features remain
readable in the Audit Log.

`AgentUser` is the one exception still in the schema: nobody signs in, but rows flagged
`showOnMap` are read for the public agent map (`backend/src/agents/locations.service.ts`).

Also removed, from the website and the admin alike: the partners page and its editor, the
teller application, the generic `/us/forms/<slug>` pages, the check-on-a-transfer page,
CMS pages (page titles and descriptions are now in code), the network-map editor (the
country list is now in code), visitor analytics, the Freshdesk widget and Google
sign-in for staff. The public URLs of the removed pages
redirect permanently to the agent application or the contact page.

Refresh tokens are stored hashed and rotate on every use. Cookies are `secure` in production,
so the admin must be served over HTTPS.

## API routes

All under `/api`. The controllers in `backend/src/**` are the reference.

| Area | Routes |
|------|--------|
| Health | `/health`, `/health/ready` |
| Public content | `/cms/nav`, `/cms/settings`, `/cms/news` |
| Public forms | `/cms/forms`, `/agents`, `/human-verification` |
| Admin | `/admin/auth`, `/admin/*` |

## Database

PostgreSQL through Prisma. Migrations live in `backend/prisma/migrations` and are
append-only. To author one during development:

```bash
cd backend
npx prisma migrate dev --name describe_your_change
```

Applying migrations locally is covered in [SETUP.md](./SETUP.md); on a server
`deploy/deploy.sh` does it.

## Checks

CI (`.github/workflows/ci.yml`) runs lint, tests and a build for the backend, and lint, a
typecheck and a build for each Next app. Locally:

```bash
cd backend && npm run lint && npm test
cd apps/web && npm run lint && npx tsc --noEmit      # same in apps/admin
```
