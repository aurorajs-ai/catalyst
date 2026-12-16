import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthenticationService } from './authentication.service';
import { SessionStore } from './session-store';

export const SIGN_IN_ROUTE = '/auth/sign-in';

/** Reads the session synchronously: it was hydrated before the first navigation. */
export const authenticatedGuard: CanActivateFn = () =>
  inject(SessionStore).tokens() ? true : inject(Router).createUrlTree([SIGN_IN_ROUTE]);

/** Where the logout page lands in a desktop browser: the logout is complete, sign-in can start. */
export const signedOutGuard: CanActivateFn = async () => {
  const authentication = inject(AuthenticationService);
  const router = inject(Router);
  await authentication.completeSignOut();
  return router.createUrlTree([SIGN_IN_ROUTE]);
};
