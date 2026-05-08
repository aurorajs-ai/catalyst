import type { EnvironmentProviders, Provider } from '@angular/core';
import {
  AUTH_GUARD,
  AuthenticationAuroraAdapterService,
  authenticationCodeGuard,
  AuthenticationService,
  GRAPHQL_ERROR_HANDLER,
  provideApollo,
  provideAuthentication,
} from '@aurora';
import { auroraGraphqlErrorHandlerFactory } from './aurora-graphql-error.handler';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  ...provideApollo(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  { provide: AUTH_GUARD, useValue: authenticationCodeGuard },
  { provide: GRAPHQL_ERROR_HANDLER, useFactory: auroraGraphqlErrorHandlerFactory },
];
