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
backend/              NestJS API (auth, pages and other CMS content, public forms, agent locations, audit)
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
  removed. Each page ships with a design written in code, which the admin console can
  change (see "Pages" below); the list of payout countries
  (`apps/web/src/lib/network-countries.ts`) is code. The site reads which pages are live
  and any redesign of them, the customer menus, site settings, news, agent locations and
  the agent application's option lists from the API.
- **Browsers never call the API.** Pages fetch it server-side, and forms post to the web
  app's own `/api/*` route handlers, which forward to the API with the visitor's IP.
- **The admin** calls the API server-side (server components, server actions, middleware). It
  covers an overview dashboard, the form submissions inbox, the website's pages and its
  page builder, news, the agent locations on the public map (including spreadsheet
  import), menus, site settings, admin users and the audit log. Agent applications sent from the website arrive in the submissions inbox like
  any other form (form `agent-application`).
  Settings -> Website also carries the two switches that change what visitors
  see at once: **announcements** (up to three notices, each a bar above the
  header and/or one centred popup) and **maintenance mode** (the public site
  answers 503 with a notice instead; the admin console and the API are
  unaffected). The maintenance notice keeps the agent application, contact,
  report-a-problem and legal pages reachable unless that is switched off too,
  and anyone holding the web app's `MAINTENANCE_PASSWORD` can unlock the site
  in their own browser from the notice.
  A saved site setting or page asks the website to refresh at once; news, menus and
  agent locations appear when the website's own cache expires (1-2 minutes).

## Pages

Website -> Pages in the console lists every page of the site: the 23 built into its code
and any made in the console. For each it can:

- **Switch it off and on.** A page that is off answers "Page not found", and its links
  leave the menus and the sitemap. The two home pages are always on; the console asks
  before switching off a page visitors rely on for a legal or regulatory reason.
- **Change how it appears in search results**: the title, the description, and whether
  search engines are asked to list it.
- **Redesign it in the page builder**: a full-window editor with the live page on one side
  (drawn by the website itself, so it looks exactly as it will) and a panel to add, edit,
  reorder and remove sections and widgets. Undo and redo, desktop, tablet and phone
  previews, save as a draft, a preview link that lasts an hour, publish now or at a set
  time, and the last 30 versions to go back to.
- **Make a new page** under `/us` or `/company`, starting from a template; duplicate a page;
  move one to the trash and restore it.

How it is built:

- A page is a **document**: a list of full-width blocks (page title, section, call to
  action, figures), where a section holds columns of widgets (text, cards, checklist,
  steps, questions, fact table, notice, panel, statement, buttons, image).
  `packages/shared/src/pages/blocks.ts` defines it; `apps/web/src/components/blocks`
  draws it with the same markup and classes as `components/ui.tsx`.
- **Built-in pages** are listed in `packages/shared/src/pages/built-in.ts` with their titles
  and descriptions, and each has a default document in `packages/shared/src/pages/defaults`.
  That document is what the site serves until someone publishes a change, and what "Reset
  to the original design" returns to. Paths stay in `apps/web/src/lib/routes.ts`; a test
  fails when the two lists disagree.
- **Modules** are the parts of a page that need code: the forms, the agent finder, the
  licence register, lists drawn from data. The builder places, moves and removes them; what
  is inside is changed by a developer (`packages/shared/src/pages/modules.ts` names them,
  `apps/web/src/page-modules` holds the components). The Newsroom is the one page still
  drawn as a single module.
- **Dynamic values** such as `{{company.tollFree}}` or `{{licenses.count}}` can be typed
  into any text, so a page never repeats a fact the site keeps elsewhere
  (`packages/shared/src/pages/tokens.ts`).
- The API stores a page's live blocks and its unpublished draft separately, and cleans
  every HTML field and link when a page is saved and again when it is read
  (`backend/src/cms/page-content.ts`).
- The builder's live preview is the website's `/builder-canvas` page in a frame, sent the
  document being edited with `postMessage`. Only the console's origin (`ADMIN_URL` in the
  web app's env) may frame that page or have its messages drawn; every other page of the
  site refuses framing as before.

- **Pages made in the console** have no route of their own. The web app's middleware
  rewrites a request for a live one to `app/site-page` (`apps/web/src/lib/custom-pages.ts`),
  so an address nothing answers still gets the ordinary "Page not found" page. The
  middleware keeps the list of live pages for five seconds, so a page published for the
  first time appears within that long; a change to a page already on the site shows at
  once.

A console-made page cannot take an address the site's code answers first (a destination,
an agent location, a news post, an old redirected address). Images are added by web
address; the console has no file uploads.

## Auth

Only admins sign in. Tokens are signed with `ADMIN_JWT_SECRET`.

- **Admin** - two roles. No sign-up; admins are invited by an Administrator, who can also
  change another user's role on the Users screen. Cookies `aat` (access) and `art`
  (refresh), refreshed by the admin app's middleware.

  | Role | Stored as | Can open |
  |------|-----------|----------|
  | Administrator | `SUPER_ADMIN` | Everything below, plus Settings (Website, System), Users and the Audit Log |
  | Editor | `EDITOR` | Dashboard, Submissions, Pages, News, Agent Locations, Menus |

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
the network-map editor (the country list is now in code), visitor analytics, the
Freshdesk widget and Google sign-in for staff. The earlier CMS pages were removed too;
the Pages screen above is their replacement, built on the current design system. The public URLs of the removed pages
redirect permanently to the agent application or the contact page.

Refresh tokens are stored hashed and rotate on every use. Cookies are `secure` in production,
so the admin must be served over HTTPS.

## API routes

All under `/api`. The controllers in `backend/src/**` are the reference.

| Area | Routes |
|------|--------|
| Health | `/health`, `/health/ready` |
| Public content | `/cms/pages`, `/cms/nav`, `/cms/settings`, `/cms/news` |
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
