import type { EnvironmentProviders, Provider } from '@angular/core';
import {
  AUTH_GUARD,
  AuthenticationAuroraAdapterService,
  authenticationCodeGuard,
  AuthenticationService,
  provideApollo,
  provideAuthentication,
} from '@aurora';

export const provideAurora = (): Array<Provider | EnvironmentProviders> => [
  provideAuthentication(),
  ...provideApollo(),
  { provide: AuthenticationService, useClass: AuthenticationAuroraAdapterService },
  { provide: AUTH_GUARD, useValue: authenticationCodeGuard },
];
