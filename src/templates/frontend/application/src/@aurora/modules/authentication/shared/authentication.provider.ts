import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  EnvironmentProviders,
  Provider,
  inject,
  provideEnvironmentInitializer,
} from '@angular/core';
import { authenticationInterceptor } from './authentication.interceptor';
import { AuthenticationService } from './authentication.service';

export const provideAuthentication = (): Array<Provider | EnvironmentProviders> => {
  return [
    provideHttpClient(withInterceptors([authenticationInterceptor])),
    provideEnvironmentInitializer(() => inject(AuthenticationService)),
  ];
};
