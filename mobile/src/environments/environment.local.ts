import { defineEnvironment } from './environment.type';

// Replaced at build/serve time via `--define` (see angular.json build.configurations.local and
// scripts/mobile-dev.ts), so each worktree talks to its own backend instance.
declare const AURORA_BACKEND_PORT: string;

export const environment = defineEnvironment({
  production: false,
  api: {
    graphql: `http://localhost:${AURORA_BACKEND_PORT}/graphql`,
    rest: `http://localhost:${AURORA_BACKEND_PORT}/api`,
  },
  lang: {
    fallback: 'es',
    langs: ['es', 'en'],
  },
  appearance: {
    palette: 'neutral',
    style: 'soft',
  },
  oAuth: {
    applicationCode: 'aurora-mobile',
    returnAddress: 'http://localhost:8299/auth/callback',
  },
});
