import type { EnvironmentProviders, Provider } from '@angular/core';
import { TRANSLOCO_SCOPE } from '@jsverse/transloco';
import { provideApollo as provideApolloLibrary } from 'apollo-angular';
import { apolloFactory } from './apollo.factory';
import { auroraGraphqlAuthHandlerFactory } from './handlers/aurora-graphql-auth.handler';
import { GRAPHQL_AUTH_HANDLER } from './handlers/graphql.tokens';

export const provideApollo = (): Array<Provider | EnvironmentProviders> => [
  provideApolloLibrary(() => apolloFactory()),
  // Transparent token refresh is a framework default: wire the DI-aware auth handler so any app
  // using provideApollo() gets refresh-on-401 (single-flight, retry-once) without wiring it.
  { provide: GRAPHQL_AUTH_HANDLER, useFactory: auroraGraphqlAuthHandlerFactory },
  // apollo Error Translations
  {
    provide: TRANSLOCO_SCOPE,
    useValue: 'error',
    multi: true,
  },
];
