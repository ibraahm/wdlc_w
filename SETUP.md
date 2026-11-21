# Local development

How to run the platform on your own machine. For what the pieces are, see
[README.md](./README.md); for servers, see [deploy/DEPLOYMENT.md](./deploy/DEPLOYMENT.md).

| Service | Folder | Local URL |
|---------|--------|-----------|
| API | `backend/` | http://localhost:4000/api |
| Public website | `apps/web/` | http://localhost:3000 |
| Admin | `apps/admin/` | http://localhost:3002 |

## 1. Prerequisites

- Node.js 20 or newer (`node -v`)
- PostgreSQL 14 or newer, running locally
- Git

## 2. Create the database

```bash
psql -U postgres <<'SQL'
CREATE DATABASE wdlc;
CREATE USER wdlc_user WITH ENCRYPTED PASSWORD 'devpassword';
ALTER DATABASE wdlc OWNER TO wdlc_user;
SQL
```

Migrations create the tables.

## 3. Install dependencies

The Next apps are an npm workspace installed from the repo root. The backend has its own
lockfile and is installed separately.

```bash
npm install
npm install --prefix backend
```

## 4. Environment files

Each service reads its own env file; none are committed. Copy the examples:

```bash
cp backend/.env.example     backend/.env
cp apps/web/.env.example    apps/web/.env.local
cp apps/admin/.env.example  apps/admin/.env.local
```

The examples document every variable and work as they are for local development, apart
from two edits in `backend/.env`:

- `DATABASE_URL` - point it at the database from step 2, e.g.
  `postgresql://wdlc_user:devpassword@localhost:5432/wdlc?schema=public`
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` - the admin login that step 5 creates

In development emails are printed to the API console, so no mail settings are needed.

## 5. Prepare the database

```bash
cd backend
npx prisma migrate deploy     # create the tables
npx prisma generate           # generate the typed client
npm run db:seed               # first Administrator (SUPER_ADMIN) and starter content
cd ..
```

## 6. Run

One terminal per service, from the repo root:

```bash
npm run dev:backend    # http://localhost:4000/api
npm run dev:web        # http://localhost:3000
npm run dev:admin      # http://localhost:3002
```

Check the API with `curl -s http://localhost:4000/api/health`, then sign in to the admin
with the seed login from step 4. The seed login is an Administrator; the other role, Editor,
sees everything except Settings, Users and the Audit Log (see "Auth" in the
[README](./README.md)).

## 7. After pulling new code

```bash
npm install
npm install --prefix backend
cd backend && npx prisma migrate deploy && npx prisma generate && cd ..
```

If `git pull` stops on a modified `package-lock.json`, discard the local change first:
`git checkout -- package-lock.json backend/package-lock.json`.

## Common issues

| Symptom | Fix |
|---------|-----|
| API won't start, `EADDRINUSE :4000` | Another process holds the port: `lsof -i :4000`, then `kill <pid>`. |
| Type or runtime errors about unknown Prisma fields | Run `npx prisma generate` in `backend/`. |
| `Can't reach database server` | PostgreSQL isn't running or `DATABASE_URL` is wrong. URL-encode special characters in the password. |
| Password-reset or setup emails don't arrive | In development they are logged in the `npm run dev:backend` output. |
| A changed `NEXT_PUBLIC_*` value has no effect | Restart that app; these are read when it starts. |
