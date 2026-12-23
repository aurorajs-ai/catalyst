import {
  EnvironmentProviders,
  Provider,
  inject,
  provideEnvironmentInitializer,
} from '@angular/core';
import { AuthenticatedInitializerRunner } from './authenticated-initializer';
import { AuthenticationService } from './authentication.service';
import { BrowserSessionApi } from './browser-session.api';
import { SessionRecoveryCoordinatorService } from './session-recovery-coordinator.service';
import { SessionStore } from './session-store.service';

export const provideAuthentication = (): Array<Provider | EnvironmentProviders> => {
  return [
    SessionStore,
    BrowserSessionApi,
    SessionRecoveryCoordinatorService,
    // First: it deletes the credentials that earlier versions stored.
    provideEnvironmentInitializer(() => inject(SessionStore)),
    provideEnvironmentInitializer(() => inject(AuthenticationService)),
    // Starts the authenticated-initializer runner so `provideAuthenticatedInitializer` callbacks
    // fire when the session is established (sign-in or already-valid session on load).
    provideEnvironmentInitializer(() => inject(AuthenticatedInitializerRunner)),
  ];
};
