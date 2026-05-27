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
  CurrentAccountService,
  GRAPHQL_ERROR_HANDLER,
  LangService,
  provideApollo,
  provideAuthenticatedInitializer,
  provideAuthentication,
  provideValidationMessages,
} from '@aurora';
import { auroraGraphqlErrorHandlerFactory } from './aurora-graphql-error.handler';
import { CurrentAccountIamAdapter } from './domains/admin/bounded-contexts/iam/account';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  ...provideApollo(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  { provide: CurrentAccountService, useClass: CurrentAccountIamAdapter },
  // Load the current account once the session is established (sign-in or already-valid session on
  // load) — see provideAuthenticatedInitializer. The sidebar just reads the resulting signals.
  provideAuthenticatedInitializer(() => inject(CurrentAccountService).load()),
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
