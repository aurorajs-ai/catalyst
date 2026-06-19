import type { Environment } from './environment.type';

export const environment: Environment = {
  production: false,
  debug: false,
  authStrategy: 'password',
  api: {
    graphql: 'http://localhost:8080/graphql',
    rest: 'http://localhost:8080/api',
  },
  lang: {
    base: 'es',
    fallback: 'es',
    langs: ['es', 'en'],
  },
  oAuth: {
    applicationCode: 'aurora',
    applicationSecret: 'aurora-dev-secret',
  },
  appearance: {
    theme: 'theme-neutral',
    layout: '',
    themeSelector: true,
    palettes: [{ id: 'theme-neutral', label: 'Neutral' }, { id: 'theme-amber-minimal', label: 'Amber' }],
  },
  msEntraId: {
    tenant: '',
    authority: '',
    clientId: '',
    redirectUri: '',
    scopes: [],
  },
};
