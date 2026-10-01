import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { of, switchMap } from 'rxjs';
import { AuthenticationService } from '../../shared/authentication.service';
import { startAuthorizationRequest } from '../../shared/authorization-request';

/**
 * `AUTH_GUARD` of the local strategy. A missing session does not render a login form: it starts an
 * authorization code + PKCE request, and the backend either answers with a code (live hub session)
 * or sends the user to the sign-in form with a `continue` back to this request.
 *
 * `/sign-out` is never recorded as the post-login destination.
 */
export const authenticationLocalGuard: CanActivateFn = (route, state) => {
  const authenticationService = inject(AuthenticationService);

  return authenticationService.check().pipe(
    switchMap((authenticated) => {
      if (!authenticated) {
        void startAuthorizationRequest(state.url === '/sign-out' ? '' : state.url);
        return of(false);
      }

      return of(true);
    }),
  );
};
