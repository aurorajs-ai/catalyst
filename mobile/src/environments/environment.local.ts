import type { Environment } from './environment.type';

// Replaced at build/serve time via `--define` (see angular.json build.configurations.local and
// scripts/mobile-dev.ts), so each worktree talks to its own backend instance.
declare const AURORA_BACKEND_PORT: string;

export const environment: Environment = {
  production: false,
  api: {
    graphql: `http://localhost:${AURORA_BACKEND_PORT}/graphql`,
  },
  lang: {
    fallback: 'es',
    langs: ['es', 'en'],
  },
};
