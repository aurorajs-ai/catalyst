import type { Environment } from './environment.type';

export const environment: Environment = {
  production: false,
  debug: true,
  authStrategy: 'password',
  api: {
    graphql: 'http://localhost:8080/graphql',
    rest: 'http://localhost:8080/api',
  },
  lang: {
    base: 'es',
    fallback: 'es',
    langs: ['es', 'en', 'pt'],
  },
  oAuth: {
    applicationCode: 'aurora',
    applicationSecret: 'aurora-dev-secret',
  },
  appearance: {
    theme: 'theme-default',
    layout: 'classy',
  }
};
