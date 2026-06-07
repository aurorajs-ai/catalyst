import {
  inject,
  provideAppInitializer,
  type EnvironmentProviders,
  type Provider,
} from '@angular/core';
import {
  AUTH_GUARD,
  AuthenticationAuroraAdapterService,
  authenticationCodeGuard,
  authenticationPasswordGuard,
  AuthenticationService,
  CurrentAccountService,
  LangService,
  provideApollo,
  provideAuthenticatedInitializer,
  provideAuthentication,
  provideValidationMessages,
} from '@aurora';
import { environment } from 'environments/environment';
import { CurrentAccountIamAdapter } from './domains/admin/bounded-contexts/iam/account';

// Resolve the correct authentication guard once at module initialisation time.
// The strategy is a deploy-time constant read from the environment: no runtime
// switching is needed or supported.
const authGuardByStrategy =
  environment.authStrategy === 'authorization-code'
    ? authenticationCodeGuard
    : authenticationPasswordGuard;

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  ...provideApollo(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  { provide: CurrentAccountService, useClass: CurrentAccountIamAdapter },
  // Load the current account once the session is established (sign-in or already-valid session on
  // load) — see provideAuthenticatedInitializer. The sidebar just reads the resulting signals.
  provideAuthenticatedInitializer(() => inject(CurrentAccountService).load()),
  // AUTH_GUARD is wired from environment.authStrategy:
  //   'password'            → authenticationPasswordGuard (local login form + Password Grant)
  //   'authorization-code' → authenticationCodeGuard (delegates to hub, no local form)
  { provide: AUTH_GUARD, useValue: authGuardByStrategy },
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
