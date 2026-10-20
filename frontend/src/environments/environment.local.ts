import type { Environment } from './environment.type';

// Replaced at build/serve time via Angular's `--define` (see angular.json's
// build.configurations.local for the default, and scripts/dev.ts for the per-worktree
// override), so each worktree's frontend talks to its own backend instance.
declare const AURORA_BACKEND_PORT: string;

const backendOrigin = `http://localhost:${AURORA_BACKEND_PORT}`;

export const environment: Environment = {
  production: false,
  debug: true,
  authStrategy: 'local',
  api: {
    graphql: `${backendOrigin}/graphql`,
    rest: `${backendOrigin}/api`,
  },
  lang: {
    base: 'es',
    fallback: 'es',
    langs: ['es', 'en'],
  },
  calendar: {
    weekStartsOn: 1,
  },
  oAuth: {
    applicationCode: 'aurora',
  },
  appearance: {
    brand: { name: 'Aurora', subtitle: 'Catalyst' },
    theme: 'theme-neutral',
    layout: '',
    themeSelector: true,
    palettes: [
      { id: 'theme-neutral', label: 'Neutral' },
      {
        id: 'theme-amber-minimal',
        label: 'Amber',
        fontHref:
          'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Source+Serif+4:wght@100..900&family=JetBrains+Mono:wght@100..900&display=swap',
      },
      {
        id: 'theme-avvale',
        label: 'Avvale',
        fontHref:
          'https://fonts.googleapis.com/css2?family=72:wght@100..900&family=72Mono:wght@100..900&display=swap',
      },
      {
        id: 'theme-modern-minimal',
        label: 'Modern minimal',
        fontHref:
          'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&family=Source+Serif+4:wght@100..900&family=JetBrains+Mono:wght@100..900&display=swap',
      },
      {
        id: 'theme-sap',
        label: 'Sap',
        fontHref:
          'https://fonts.googleapis.com/css2?family=72:wght@100..900&family=72Mono:wght@100..900&display=swap',
      },
      {
        id: 'theme-sap-flat',
        label: 'Sap Flat',
        fontHref:
          'https://fonts.googleapis.com/css2?family=72:wght@100..900&family=72Mono:wght@100..900&display=swap',
      },
      {
        id: 'theme-sap-minimal',
        label: 'Sap Minimal',
        fontHref:
          'https://fonts.googleapis.com/css2?family=72:wght@100..900&family=72Mono:wght@100..900&display=swap',
      },
    ],
  },
  msEntraId: {
    tenant: 'a42e5409-0ade-4beb-8099-84afd4e0f1ec',
    authority: 'https://login.microsoftonline.com/a42e5409-0ade-4beb-8099-84afd4e0f1ec',
    clientId: '2335f98c-157c-4b47-b9a9-2460d3a6f187',
    redirectUri: 'http://localhost:4200',
    scopes: ['api://fdd5a468-ad9f-4c84-8ef5-f8123008826c/access_as_user'],
  },
};
