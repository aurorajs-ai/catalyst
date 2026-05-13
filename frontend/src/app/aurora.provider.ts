import type { EnvironmentProviders, Provider } from '@angular/core';
import {
  AUTH_GUARD,
  AuthenticationAuroraAdapterService,
  authenticationCodeGuard,
  AuthenticationService,
  GRAPHQL_ERROR_HANDLER,
  provideApollo,
  provideAuthentication,
  provideValidationMessages,
} from '@aurora';
import { auroraGraphqlErrorHandlerFactory } from './aurora-graphql-error.handler';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  ...provideApollo(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  { provide: AUTH_GUARD, useValue: authenticationCodeGuard },
  { provide: GRAPHQL_ERROR_HANDLER, useFactory: auroraGraphqlErrorHandlerFactory },
  provideValidationMessages({
    uniqueEmail: { key: 'Validations.UniqueEmail' },
    uniqueUsername: { key: 'Validations.UniqueUsername' },
    matchOther: { key: 'Validations.MatchOther' },
    passwordRule: { key: 'Validations.PasswordRule' },
  }),
];
