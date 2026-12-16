import { EnvironmentProviders, inject, provideAppInitializer, Provider } from '@angular/core';
import { KeychainAccess, SecureStorage } from '@aparajita/capacitor-secure-storage';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';
import { NavController } from '@ionic/angular';
import { environment } from 'environments/environment';
import { BrowserSessionStorage } from './adapters/browser-session-storage';
import { CapacitorAppPreferences } from './adapters/capacitor-app-preferences';
import { CapacitorAuthBrowser } from './adapters/capacitor-auth-browser';
import { AuthSessionAuthBrowser } from './adapters/native-auth-session-auth-browser';
import { RedirectAuthBrowser } from './adapters/redirect-auth-browser';
import { SecureSessionStorage } from './adapters/secure-session-storage';
import { SIGN_IN_ROUTE } from './authentication.guard';
import { AuthenticationService } from './authentication.service';
import { FIRST_RUN_CLEANUP } from './authentication.tokens';
import { clearSecureStorageOnFirstRun } from './first-run-cleanup';
import { AppPreferences } from './ports/app-preferences';
import { AuthBrowser } from './ports/auth-browser';
import { SessionStorage } from './ports/session-storage';
import { SessionStore } from './session-store';

export const CALLBACK_PATH = '/auth/callback';

/** `https://localhost` on Android, `capacitor://localhost` on iOS, a desktop browser otherwise. */
const isDevice = (): boolean => Capacitor.isNativePlatform();

/**
 * The address the system browser returns to. On a device it is the registered one; in a desktop
 * browser the page itself receives the redirect, so it is the origin of the page.
 */
export const returnAddress = (): string =>
  isDevice() ? environment.oAuth.returnAddress : `${window.location.origin}${CALLBACK_PATH}`;

export function provideAuthentication(): (Provider | EnvironmentProviders)[] {
  return [
    {
      provide: SessionStorage,
      useFactory: (): SessionStorage =>
        isDevice()
          ? new SecureSessionStorage(SecureStorage, KeychainAccess.whenUnlockedThisDeviceOnly)
          : new BrowserSessionStorage(sessionStorage, false),
    },
    { provide: AppPreferences, useFactory: () => new CapacitorAppPreferences() },
    {
      provide: FIRST_RUN_CLEANUP,
      useFactory: () => {
        if (!isDevice()) return { run: async () => undefined };
        const preferences = inject(AppPreferences);
        const storage = inject(SessionStorage);
        return { run: () => clearSecureStorageOnFirstRun(preferences, storage) };
      },
    },
    {
      provide: AuthBrowser,
      useFactory: (): AuthBrowser => {
        switch (Capacitor.getPlatform()) {
          case 'android':
            return new CapacitorAuthBrowser(Browser, App);
          case 'ios':
            return new AuthSessionAuthBrowser();
          default:
            return new RedirectAuthBrowser();
        }
      },
    },
    {
      provide: AuthenticationService,
      useFactory: (): AuthenticationService => {
        const navigation = inject(NavController);
        return new AuthenticationService({
          config: {
            restUrl: environment.api.rest,
            applicationCode: environment.oAuth.applicationCode,
            returnAddress: returnAddress(),
          },
          session: inject(SessionStore),
          storage: inject(SessionStorage),
          browser: inject(AuthBrowser),
          fetch: (input, init) => fetch(input, init),
          // The root navigation destroys every page kept in the Ionic stack: none of the ended
          // session may be shown to the next person who signs in on this device.
          goToSignIn: () => void navigation.navigateRoot(SIGN_IN_ROUTE, { replaceUrl: true }),
        });
      },
    },
    // Before the first navigation, so a guard reads the session synchronously
    provideAppInitializer(() => inject(SessionStore).hydrate()),
  ];
}
