import { defineEnvironment } from './environment.type';

export const environment = defineEnvironment({
  production: false,
  api: {
    graphql: 'http://localhost:8080/graphql',
    rest: 'http://localhost:8080/api',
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
