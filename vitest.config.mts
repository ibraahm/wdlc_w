import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const dir = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// Pure-logic tests only (node environment, no DOM). Each app resolves `@/` to
// its own src, as its tsconfig does.
const app = (name: string) => ({
  resolve: { alias: { '@': dir(`./apps/${name}/src`) } },
  test: { name, root: dir(`./apps/${name}`), include: ['src/**/*.test.ts'] },
});

export default defineConfig({
  test: {
    // West of Greenwich on purpose: date-only values must not slip a day there.
    env: { TZ: 'America/Los_Angeles' },
    projects: [
      app('admin'),
      app('web'),
      { test: { name: 'shared', root: dir('./packages/shared'), include: ['src/**/*.test.ts'] } },
    ],
  },
});
