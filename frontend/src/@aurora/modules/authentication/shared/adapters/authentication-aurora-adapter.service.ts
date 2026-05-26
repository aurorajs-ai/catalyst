import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { catchError, first, Observable, of, switchMap, throwError } from 'rxjs';
import { oAuthCreateToken } from '../../data-access/authentication.graphql';
import { isTokenExpired } from '../authentication';
import { AuthenticationService } from '../authentication.service';
import { ClientGrantType, type OAuthTokens } from '../authentication.types';
import { TokenStore } from '../token-store.service';

@Injectable()
export class AuthenticationAuroraAdapterService extends AuthenticationService {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly tokenStore = inject(TokenStore);

  signIn(credentials: { email: string; password: string }): Observable<boolean> {
    if (this.tokenStore.authenticated()) {
      return throwError(() => new Error('User is already logged in.'));
    }

    return this.apollo
      .mutate<{ oAuthCreateToken: OAuthTokens }>({
        mutation: oAuthCreateToken,
        variables: {
          payload: {
            username: credentials.email,
            password: credentials.password,
            grantType: ClientGrantType.PASSWORD,
          },
        },
      })
      .pipe(
        switchMap((response) => {
          const next = response.data?.oAuthCreateToken;
          if (next) this.tokenStore.setCredentials(next);
          return of(true);
        }),
      );
  }

  signInUsingRefreshToken(): Observable<boolean> {
    return this.apollo
      .mutate<{ oAuthCreateToken: OAuthTokens }>({
        mutation: oAuthCreateToken,
        variables: {
          payload: {
            refreshToken: this.tokenStore.refreshToken(),
            grantType: ClientGrantType.REFRESH_TOKEN,
          },
        },
      })
      .pipe(
        first(),
        switchMap((response) => {
          const next = response.data?.oAuthCreateToken;
          if (next) this.tokenStore.setCredentials(next);
          return of(true);
        }),
        catchError(() => {
          // refresh token rejected by backend, clear stale credentials
          this.tokenStore.clear();
          return of(false);
        }),
      );
  }

  signOut(): Observable<boolean> {
    this.tokenStore.clear();
    return of(true);
  }

  signUp(user: { name: string; email: string; password: string }): Observable<boolean> {
    // TODO: implement with actual mutation
    return of(true);
  }

  forgotPassword(email: string, origin: string = window.location.origin): Observable<boolean> {
    // TODO: implement with actual iamForgotPasswordUserMutation
    return of(true);
  }

  resetPassword(password: string, token: string): Observable<boolean> {
    // TODO: implement with actual iamResetPasswordUserMutation
    return of(true);
  }

  check(): Observable<boolean> {
    const access = this.tokenStore.accessToken();
    const refresh = this.tokenStore.refreshToken();

    if (!access || !refresh) {
      this.tokenStore.clear();
      return of(false);
    }

    // The refresh token is OPAQUE (RFC 6749 — random bytes, not a JWT), so its expiry
    // cannot be inspected client-side; only the backend knows it (stored in DB). We do NOT
    // run isTokenExpired() on it. If the access token is expired we attempt a refresh: the
    // backend validates the refresh token and answers invalid_grant if it is expired/revoked,
    // which signInUsingRefreshToken() turns into clear() + of(false).
    if (isTokenExpired(access)) {
      return this.signInUsingRefreshToken();
    }

    return of(true);
  }
}
