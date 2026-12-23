import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthenticationService } from '../../shared/authentication.service';
import { startSignIn } from '../../shared/authorization-request';
import { SessionRecoveryCoordinatorService } from '../../shared/session-recovery-coordinator.service';

/**
 * `AUTH_GUARD` of both strategies. A missing session starts the sign-in at the backend. A state
 * that cannot be read is not a sign-out: the user reads a notice and nothing navigates.
 */
export const sessionLoginGuard: CanActivateFn = (route, state) => {
  const authenticationService = inject(AuthenticationService);
  const coordinator = inject(SessionRecoveryCoordinatorService);

  return authenticationService.check().pipe(
    map((authenticated) => {
      if (!authenticated) startSignIn(state.url);
      return authenticated;
    }),
    catchError(() => {
      coordinator.notifyUnavailable();
      return of(false);
    }),
  );
};
