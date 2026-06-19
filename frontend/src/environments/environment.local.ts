import type { Environment } from './environment.type';

export const environment: Environment = {
  production: false,
  debug: true,
  authStrategy: 'password',
  api: {
    graphql: 'http://localhost:9080/graphql',
    rest: 'http://localhost:9080/api',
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
    theme: 'theme-neutral',
    layout: '',
    themeSelector: true,
    palettes: [{ id: 'theme-neutral', label: 'Neutral' }, { id: 'theme-amber-minimal', label: 'Amber' }],
  },
  msEntraId: {
    tenant: 'a42e5409-0ade-4beb-8099-84afd4e0f1ec',
    authority: 'https://login.microsoftonline.com/a42e5409-0ade-4beb-8099-84afd4e0f1ec',
    clientId: '2335f98c-157c-4b47-b9a9-2460d3a6f187',
    redirectUri: 'http://localhost:4200',
    scopes: ['api://fdd5a468-ad9f-4c84-8ef5-f8123008826c/access_as_user'],
  },
};
