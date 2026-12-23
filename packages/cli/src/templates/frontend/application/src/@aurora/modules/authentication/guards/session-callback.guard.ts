import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { RedirectCommand, Router } from '@angular/router';
import { catchError, from, map, of, switchMap } from 'rxjs';
import { takeRedirectURL } from '../shared/authorization-request';
import { BrowserSessionApi } from '../shared/browser-session.api';
import { LandingResolverService } from '../shared/landing-resolver.service';
import { SessionStore } from '../shared/session-store.service';

/**
 * The callback of both strategies (`/auth/callback` and `/callback`): the backend redeems the code
 * and opens the session. A failure goes to `/callback-error` WITHOUT starting the sign-in again,
 * so a failing exchange can never loop.
 */
export const sessionCallbackGuard: CanActivateFn = (route) => {
  const api = inject(BrowserSessionApi);
  const router = inject(Router);
  const sessionStore = inject(SessionStore);
  const landingResolver = inject(LandingResolverService);

  // The landing is returned as this guard's redirect, never navigated on the side: that would
  // cancel this navigation. replaceUrl keeps the one-time code and the state out of history.
  const redirect = (url: string) => new RedirectCommand(router.parseUrl(url), { replaceUrl: true });

  const redirectURL = takeRedirectURL();
  const code = route.queryParamMap.get('code');
  const state = route.queryParamMap.get('state');
  if (!code || !state) {
    return of(redirect('/callback-error'));
  }

  return api.exchange(code, state).pipe(
    switchMap((session) => {
      sessionStore.set(session);
      return from(landingResolver.resolve(redirectURL)).pipe(map(redirect));
    }),
    catchError(() => of(redirect('/callback-error'))),
  );
};
