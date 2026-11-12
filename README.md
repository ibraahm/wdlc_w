# World Direct Link - WDLC Platform

Monorepo for the **World Direct Link, Corp.** money-transmitter platform: a NestJS API, the
public website, and an admin back-office for content, compliance and operations.

- Run it locally: **[SETUP.md](./SETUP.md)**
- Install on a server, deploy, operate: **[deploy/DEPLOYMENT.md](./deploy/DEPLOYMENT.md)**
- Brand and copy rules: [docs/BRAND-GUIDE.md](./docs/BRAND-GUIDE.md)
- `npm audit` triage: [docs/DEPENDENCY-AUDIT.md](./docs/DEPENDENCY-AUDIT.md)

## Repository structure

```
backend/              NestJS API (auth, CMS, agents and due diligence, training, analytics, audit)
  prisma/             schema.prisma, migrations, seed and one-off data scripts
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
| Auth | JWT with separate admin and agent signing secrets, rotating refresh tokens in httpOnly cookies, bcrypt; optional Google sign-in for admins |
| Email | SMTP, or SendGrid when SMTP is not configured; logged to the console when neither is |
| Documents | `pdfkit` (agent application PDFs, training certificates), `exceljs` (location import) |
| Bot protection | Server-signed math challenge on logins and public forms; `@nestjs/throttler` rate limits |
| Processes | PM2 behind nginx |

## How the pieces fit

- **The API** listens on loopback only, under the `/api` prefix. It is never exposed to the
  internet.
- **The public website** has two halves: the customer site under `/us` (send money, find an
  agent, become an agent, support, legal) and the corporate site under `/company` (about,
  compliance, licenses, news). `/` and every pre-split URL redirect to their new home; the
  rules are in `apps/web/next.config.mjs`. Pages are written in code and read CMS data
  (navigation, settings, news, forms, the agent and partner network) from the API.
- **Browsers never call the API.** Pages fetch it server-side, and forms post to the web
  app's own `/api/*` route handlers, which forward to the API with the visitor's IP.
- **The admin** calls the API server-side (server components, server actions, middleware). It
  covers navigation, news, the agent and partner network, agent applications and
  due-diligence files, branches and users, requests, form submissions, training courses and
  reports, visitor analytics, the audit log, and site settings including maintenance mode.
  A saved site setting or network-map change asks the website to refresh at once; news,
  menus, pages and agent locations appear when the website's own cache expires (1-2 minutes).
- **The agent portal** was retired and its app removed from this repo. The API still serves
  its `/api/portal/*` routes; portal welcome and setup emails are sent only when
  `AGENT_PORTAL_ENABLED=true`.

## Auth

Admin and agent tokens are separate systems on the same API, told apart by a `portal` claim
and signed with different secrets (`ADMIN_JWT_SECRET`, `AGENT_JWT_SECRET`).

- **Admin** - roles `SUPER_ADMIN`, `COMPLIANCE_OFFICER`, `MANAGER`, `EDITOR`,
  `REGIONAL_OFFICER`, `AUDITOR`. No sign-up;
  admins are created by a `SUPER_ADMIN`. Cookies `aat` (access) and `art` (refresh), refreshed
  by the admin app's middleware.
- **Agent** - accounts are issued when an application is approved; there is no sign-up.

Refresh tokens are stored hashed and rotate on every use. Cookies are `secure` in production,
so the admin must be served over HTTPS.

## API routes

All under `/api`. The controllers in `backend/src/**` are the reference.

| Area | Routes |
|------|--------|
| Health | `/health`, `/health/ready` |
| Public content | `/cms/pages`, `/cms/nav`, `/cms/settings`, `/cms/news`, `/cms/network`, `/cms/partners` |
| Public forms | `/cms/forms`, `/agents`, `/agents/tellers`, `/human-verification` |
| Analytics ingest | `/analytics` |
| Admin | `/admin/auth`, `/admin/*` |
| Agent portal | `/portal/auth`, `/portal/training`, `/portal/requests` |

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
