import {
  inject,
  provideAppInitializer,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import {
  AUTH_GUARD,
  AuthenticationAuroraAdapterService,
  authenticationPasswordGuard,
  AuthenticationService,
  GRAPHQL_ERROR_HANDLER,
  LangService,
  provideApollo,
  provideAuthentication,
  provideValidationMessages,
} from '@aurora';
import { auroraGraphqlErrorHandlerFactory } from './aurora-graphql-error.handler';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  ...provideApollo(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  // { provide: AUTH_GUARD, useValue: authenticationCodeGuard },
  { provide: AUTH_GUARD, useValue: authenticationPasswordGuard },
  { provide: GRAPHQL_ERROR_HANDLER, useFactory: auroraGraphqlErrorHandlerFactory },
  provideValidationMessages({
    uniqueEmail: { key: 'Validations.UniqueEmail' },
    uniqueUsername: { key: 'Validations.UniqueUsername' },
    matchOther: { key: 'Validations.MatchOther' },
    passwordRule: { key: 'Validations.PasswordRule' },
  }),
  // Non-blocking: kick off lang load at boot. The signal hydrates synchronously
  // from SessionService localStorage; this just refreshes/warms when stale.
  // If the request fails, the app still boots and uses the cached or empty state.
  provideAppInitializer(() => {
    inject(LangService)
      .load()
      .catch((err) => {
        console.error('[LangService] initial load failed, using cached/empty state', err);
      });
  }),
];
