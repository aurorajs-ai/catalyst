import {
  EnvironmentProviders,
  Provider,
  inject,
  provideEnvironmentInitializer,
} from '@angular/core';
import { AuthenticationService } from './authentication.service';
import { TokenStore } from './token-store.service';

export const provideAuthentication = (): Array<Provider | EnvironmentProviders> => {
  return [TokenStore, provideEnvironmentInitializer(() => inject(AuthenticationService))];
};
