import type { Environment } from './environment.type';

export const environment: Environment = {
  production: false,
  api: {
    graphql: 'http://localhost:8080/graphql',
  },
  lang: {
    fallback: 'es',
    langs: ['es', 'en'],
  },
};
