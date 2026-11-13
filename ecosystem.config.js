// PM2 process definitions for the WDLC stack: the one place that names the
// processes and says where and how each starts. The deploy scripts start and
// restart through this file (deploy/lib/steps.sh), never by process name.
//
//   pm2 startOrRestart ecosystem.config.js && pm2 save
//
// Paths are resolved relative to this file, so it works wherever the repo is
// checked out. Each app reads its own env file: backend/.env and
// apps/<app>/.env.local. The Next apps' ports are set by their `start` script
// in package.json.
const path = require('path');
const root = __dirname;

const api = {
  name: 'wdlc-api',
  cwd: path.join(root, 'backend'),
  script: 'dist/main.js',
  env: { NODE_ENV: 'production', PORT: '4000' },
  max_restarts: 10,
  autorestart: true,
};

const frontends = ['web', 'admin'].map((app) => ({
  name: `wdlc-${app}`,
  cwd: path.join(root, 'apps', app),
  script: 'npm',
  args: 'run start',
  env: { NODE_ENV: 'production' },
  autorestart: true,
}));

module.exports = {
  apps: [api, ...frontends],
  // Not a PM2 key. deploy/deploy.sh stops these during the build to free
  // memory while the API keeps serving.
  frontendNames: frontends.map((a) => a.name),
};
