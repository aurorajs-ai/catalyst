import type { EnvironmentProviders, Provider } from '@angular/core';
import {
  AUTH_GUARD,
  authDisabledGuard,
  AuthenticationDisabledService,
  AuthenticationService,
  provideApollo,
  provideApolloErrorTranslations,
} from '@aurora';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  ...provideApollo(),
  ...provideApolloErrorTranslations(),
  { provide: AuthenticationService, useClass: AuthenticationDisabledService },
  { provide: AUTH_GUARD, useValue: authDisabledGuard },
];
