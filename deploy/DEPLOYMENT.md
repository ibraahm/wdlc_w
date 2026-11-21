# Server install, deploy and operations

For local development see [SETUP.md](../SETUP.md). For what the services are, see
[README.md](../README.md).

## 1. What runs on the server

Three processes run under PM2 behind nginx: the API, the public website and the admin.
Their names, working directories and start commands are defined in
[`ecosystem.config.js`](../ecosystem.config.js); the Next apps' ports are in the `start`
script of their `package.json`.

| Service | Listens on | Reached by |
|---|---|---|
| API | `127.0.0.1:4000` | the two Next apps only, server-side, through `API_URL` |
| Public website | port 3000 | nginx, on the main domain |
| Admin | port 3002 | nginx, on its own HTTPS hostname |

Browsers never call the API. The website's forms post to the website's own `/api/*`
routes, which forward to the API. So nginx needs no API hostname, and it must not send
`/api` on the website's domain to port 4000.

The examples below assume the repo is at `/var/www/wdlc`.

## 2. Prerequisites

- Node.js 20 or newer and npm
- PostgreSQL, with an empty database and a user that owns it
- `pg_dump` (PostgreSQL client tools) and `curl`
- PM2 (`sudo npm install -g pm2`)
- nginx (or another reverse proxy) terminating TLS

On Ubuntu:

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs postgresql nginx
sudo npm install -g pm2

sudo -u postgres psql <<'SQL'
CREATE DATABASE wdlc;
CREATE USER wdlc_user WITH ENCRYPTED PASSWORD 'CHANGE_ME';
ALTER DATABASE wdlc OWNER TO wdlc_user;
SQL
```

## 3. First install

Clone the repo, then run one of the two installers from the repo root. Both write the env
files with generated secrets, install dependencies, apply migrations, seed the first admin
and starter content, build the three apps, and check that the built API starts and reaches
the database.

**In the terminal:**

```bash
deploy/setup.sh
```

It asks for your domain, database and admin login, and finishes by printing the PM2
command from section 5. It keeps existing env files unless you ask it to recreate them, and
seeding is a yes/no question, so it is safe to re-run after a failure.

**From a browser:**

```bash
node deploy/install-server.js          # then open the link it prints
```

It serves a form at `/installation`, protected by a one-time key printed in the terminal,
streams the install output to the page, and starts the apps with PM2 if PM2 is installed.

After a successful install both write `deploy/.installed` and delete the installer scripts
from the server. The browser installer refuses to start while that marker exists. A later
`git pull` restores the script files; the marker stays.

## 4. Environment files

Each service reads its own file. None are in git, and re-cloning the repo does not bring
them back, so keep a copy somewhere safe after every change.

| File | Generated from | Variables documented in |
|---|---|---|
| `backend/.env` | `deploy/env/backend.env.template` | `backend/.env.example` |
| `apps/web/.env.local` | `deploy/env/web.env.template` | `apps/web/.env.example` |
| `apps/admin/.env.local` | `deploy/env/admin.env.template` | `apps/admin/.env.example` |

The installers generate them. To generate them on their own, run
`deploy/generate-env.sh` (`--force` replaces existing files). Its header lists the
environment variables that pre-answer its questions.

Things to fill in by hand afterwards, all described in the example files: mail settings
(`SMTP_*` or `SENDGRID_API_KEY`) in `backend/.env`, and optionally `MAINTENANCE_PASSWORD`
and `NEXT_PUBLIC_FRESHDESK_WIDGET_ID` in `apps/web/.env.local`.

Three values must stay identical across files; the generator takes care of it, a manual
edit has to: `REVALIDATE_SECRET` (web and admin), `ANALYTICS_INGEST_KEY` (all three), and
the admin Google client ID (section 9).

After changing an env file, restart with `pm2 restart ecosystem.config.js`; every
variable without the `NEXT_PUBLIC_` prefix (including `API_URL`) is read when the app
starts. `NEXT_PUBLIC_*` values are compiled into the app, so rebuild first:
`npm run build --workspace apps/web` (or `apps/admin`).

## 5. PM2

```bash
pm2 startOrRestart ecosystem.config.js
pm2 save
pm2 startup        # once: run the command it prints so PM2 starts on boot
```

Day to day:

```bash
pm2 status
pm2 logs wdlc-api --lines 50
pm2 restart ecosystem.config.js
curl -s http://127.0.0.1:4000/api/health/ready
```

Servers installed before the scripts used `ecosystem.config.js` have the API registered
as `wdlc-backend`. `deploy/deploy.sh` replaces those processes with the ones defined in
`ecosystem.config.js` the first time it runs.

## 6. nginx

One server block per hostname, each forwarding to the local port. Every block must pass
the client headers below: the apps record the visitor's IP on signed applications and
form submissions, and use it for rate limiting and login lockout.

```nginx
# Public website
server {
  listen 443 ssl;
  server_name example.com;
  # ssl_certificate ...; ssl_certificate_key ...;
  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}

# Admin
server {
  listen 443 ssl;
  server_name secure.example.com;
  # ssl_certificate ...; ssl_certificate_key ...;
  location / {
    proxy_pass http://127.0.0.1:3002;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

Open only ports 80 and 443 in the firewall.

If the site is behind Cloudflare, see `TRUST_CF_HEADERS` in `apps/web/.env.example` and
`apps/admin/.env.example` (set it in both apps). If
requests pass through more than one proxy, see `TRUST_PROXY` in `backend/.env.example`.

## 7. Deploying new code

```bash
cd /var/www/wdlc
deploy/deploy.sh             # deploys main
deploy/deploy.sh my-branch   # or another branch
```

The script, in order:

1. Dumps the database with `pg_dump` and stops if the dump fails or is empty.
2. Pulls the branch, installs dependencies and applies migrations.
3. Stops the two Next apps to free memory, builds all three apps, and starts the Next apps
   again if a build fails. The API keeps serving throughout.
4. Runs the idempotent data scripts listed in the script.
5. Restarts everything from `ecosystem.config.js`, only if every build succeeded.

Settings, as environment variables: `BACKUP_DIR` (default `/var/backups/wdlc`),
`KEEP_BACKUPS` (default 14), `KEEP_APPS_RUNNING=1` to build without stopping the Next apps
on a server with enough memory, and `NODE_OPTIONS` to override the heap cap the script
computes.

The steps themselves are in `deploy/lib/steps.sh`, shared with the installers.

## 8. Backups and recovery

**Database.** `deploy/deploy.sh` leaves a dump in `BACKUP_DIR` before each deploy and
prints the `pg_restore` command for it. That is not a schedule; run your own, for example
from cron:

```bash
pg_dump "postgresql://wdlc_user:PASS@localhost:5432/wdlc" --format=custom --file=/var/backups/wdlc/nightly-$(date +%F).dump
```

Restore with `pg_restore -d <connection string> --clean <file>`.

**Env files.** Copy the three files from section 4 off the server after any change.

**Re-cloning.** The database is separate from the code, so deleting and re-cloning the repo
is safe as long as you put the three env files back. Then run `deploy/deploy.sh`.

**Lost env files.** The data is intact; only `backend/.env` needs the right
`DATABASE_URL`. If the API is still running, its environment can be read from the process:

```bash
pid=$(pgrep -f 'dist/main.js' | head -1)
tr '\0' '\n' < /proc/$pid/environ | grep -Ei 'DATABASE_URL|JWT|SECRET|SMTP|SENDGRID|GOOGLE|NOTIFY|ANALYTICS'
```

Secrets that cannot be recovered can be regenerated (`openssl rand -hex 32`); new JWT
secrets sign everyone out and nothing else.

## 9. Optional features

**Google sign-in for admins.** Create an OAuth 2.0 client ID (type: web application) in
Google Cloud Console with the admin URL as an authorized JavaScript origin. Put the client
ID in `ADMIN_GOOGLE_CLIENT_ID` (`backend/.env`) and `NEXT_PUBLIC_ADMIN_GOOGLE_CLIENT_ID`
(`apps/admin/.env.local`), rebuild the admin and restart. It signs in existing admin
accounts by verified email and never creates accounts.

**Admin roles after upgrading.** The admin has two roles, Administrator (`SUPER_ADMIN`) and
Editor. Accounts stored with an earlier role are not rewritten: `MANAGER` and
`COMPLIANCE_OFFICER` sign in as Editor, while `AUDITOR` and `REGIONAL_OFFICER` cannot sign
in until an Administrator picks a role for them on the Users screen. The database tables of
the removed agent-operations features (applications review, onboarding files, branch staff,
regional offices) are left in place with their data; no migration drops them.

**Maintenance mode.** Turned on in the admin under Settings. `MAINTENANCE_PASSWORD` in
`apps/web/.env.local` lets the team unlock the full site from the maintenance notice.

**Visitor country without a CDN.** See `GEOIP_DB_PATH` in `backend/.env.example`.

## 10. Hardening checklist

- [ ] HTTPS on every hostname. The admin login does not work without it: its cookies are
      `secure` in production.
- [ ] Restrict who can reach the admin hostname (VPN, IP allowlist, or proxy-level auth) in
      addition to the app login.
- [ ] Change the seed admin password after the first login, then remove `SEED_ADMIN_*` from
      `backend/.env`.
- [ ] Keep port 4000 and the app ports closed to the internet.
- [ ] Add HSTS at the proxy for the admin hostname. The website sends it itself.
- [ ] Configure mail, or password resets are only written to the log.

## 11. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Admin login succeeds, then returns to `/login` | Cookie not stored: the admin is served over plain HTTP | Serve the admin over TLS |
| Pages error, or the admin keeps returning to `/login` | The API is down or `API_URL` is wrong | `pm2 status`; `API_URL` should be `http://127.0.0.1:4000/api` |
| Website forms fail to submit | nginx sends `/api` on the website's domain to the API | Remove that `location`; the website serves `/api/*` itself (section 1) |
| API won't start, complains about JWT secrets | Placeholder, short or identical secrets | Generate new ones: `openssl rand -hex 32` |
| API won't start, complains about `ADMIN_BASE_URL` | In production it must be an `https://` URL | Fix it in `backend/.env` |
| API won't start, database error | `DATABASE_URL` wrong or migrations not applied | Fix the URL; `cd backend && npx prisma migrate deploy` |
| API won't start, `EADDRINUSE :4000` | A stale process holds the port | `ss -ltnp \| grep 4000`, stop it, then `pm2 restart ecosystem.config.js` |
| Build errors about unknown Prisma fields | Prisma client is stale | `cd backend && npx prisma generate` |
| `git pull` stops on `package-lock.json` | `npm install` rewrote it | `git checkout -- package-lock.json backend/package-lock.json` (`deploy.sh` does this) |
| Emails not sending | Mail not configured, or credentials rejected | Check `SMTP_*` or `SENDGRID_API_KEY`; `pm2 logs wdlc-api` shows "SMTP ready" or the error |
| Signed submissions record `127.0.0.1` as the IP | nginx is not passing the client headers | Add the `proxy_set_header` lines from section 6 |
| Publishing in the admin doesn't update the website | `REVALIDATE_SECRET` differs between web and admin, or `WEB_URL` is wrong | Make them match (section 4) and restart |
| A changed `NEXT_PUBLIC_*` value has no effect | It is compiled in at build time | Rebuild that app, then restart |
