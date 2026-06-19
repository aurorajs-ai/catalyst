import type { Environment } from './environment.type';

export const environment: Environment = {
  production: true,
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
    themeSelector: false,
    palettes: [{ id: 'theme-neutral', label: 'Neutral' }, { id: 'theme-amber-minimal', label: 'Amber' }],
  },
};
