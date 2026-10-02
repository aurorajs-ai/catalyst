import { HttpClient, HttpParams } from '@angular/common/http';
import { inject } from '@angular/core';
import type { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { environment } from 'environments/environment';
import { catchError, map, of } from 'rxjs';
import { toOAuthTokens } from '../shared/authentication';
import type { OAuthTokenResponse } from '../shared/authentication.types';
import {
  authorizationRedirectUri,
  clearPendingAuthorizationRequest,
  readPendingAuthorizationRequest,
} from '../shared/authorization-request';
import { LandingResolverService } from '../shared/landing-resolver.service';
import { TokenStore } from '../shared/token-store.service';

/**
 * `/auth/callback` of the local strategy: redeems the authorization code with the PKCE verifier
 * kept in `sessionStorage`. The satellite `/callback` has its own guard (BFF exchange).
 *
 * The pending request is deleted on every outcome, and a failure goes to `/callback-error`
 * WITHOUT restarting the request, so a failing exchange can never loop.
 */
export const localCallbackGuard: CanActivateFn = (route) => {
  const http = inject(HttpClient);
  const router = inject(Router);
  const tokenStore = inject(TokenStore);
  const landingResolver = inject(LandingResolverService);

  const failure = () => router.createUrlTree(['/callback-error']);

  const pending = readPendingAuthorizationRequest();
  clearPendingAuthorizationRequest();

  const code = route.queryParamMap.get('code');
  if (!pending || !code || pending.state !== route.queryParamMap.get('state')) {
    return of(failure());
  }

  const body = new HttpParams({
    fromObject: {
      grant_type: 'authorization_code',
      code,
      redirect_uri: authorizationRedirectUri(),
      code_verifier: pending.codeVerifier,
      client_id: environment.oAuth.applicationCode,
    },
  });

  return http.post<OAuthTokenResponse>(`${environment.api.rest}/o-auth/token`, body).pipe(
    map((response) => {
      tokenStore.setCredentials(toOAuthTokens(response));
      // The resolver navigates once the account load settles, so this navigation is cancelled.
      // It replaces /auth/callback: Back there would re-run this guard with no pending request.
      landingResolver.apply(pending.redirectURL, { replaceUrl: true });
      return false;
    }),
    catchError(() => of(failure())),
  );
};
