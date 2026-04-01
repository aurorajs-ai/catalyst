import type { EnvironmentProviders, Provider } from '@angular/core';
import {
  AUTH_GUARD,
  authDisabledGuard,
  AuthenticationAuroraAdapterService,
  AuthenticationService,
  provideApollo,
  provideApolloErrorTranslations,
} from '@aurora';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  ...provideApollo(),
  ...provideApolloErrorTranslations(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  { provide: AUTH_GUARD, useValue: authDisabledGuard },
];
