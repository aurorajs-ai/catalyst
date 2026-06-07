import type { CanActivateFn } from '@angular/router';
import { environment } from 'environments/environment';

/**
 * Gates the `/auth` route group based on the configured authentication strategy.
 *
 * - 'password' → returns true (local login routes are reachable as usual).
 * - 'authorization-code' → redirects the browser to the hub launcher and returns
 *   false, preventing the local login form from ever rendering. In this mode the
 *   satellite has no local authentication UI; all credential exchange happens at
 *   the remote hub.
 *
 * This guard is placed on the `path: 'auth'` route in app.routes.ts so that
 * every child route (sign-in, sign-up, …) is protected by a single decision.
 * It intentionally does NOT consult AuthenticationService because the decision
 * is purely strategic (which flow is active), not based on the user's current
 * session state.
 */
export const noLocalAuthGuard: CanActivateFn = () => {
  if (environment.authStrategy === 'authorization-code') {
    window.location.href = `${environment.api.rest}/auth/login`;
    return false;
  }

  return true;
};
