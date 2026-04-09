import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { catchError, first, Observable, of, switchMap, throwError } from 'rxjs';
import { oAuthCreateCredentials } from '../../data-access/authentication.graphql';
import { CREDENTIALS_KEY, isTokenExpired, readCredentials } from '../authentication.functions';
import { AuthenticationService } from '../authentication.service';
import { ClientGrantType, type Credentials } from '../authentication.types';

@Injectable()
export class AuthenticationAuroraAdapterService extends AuthenticationService {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);

  private readonly credentials = signal<Credentials | null>(readCredentials());

  readonly authenticated = computed(() => this.credentials() !== null);
  readonly accessToken = computed(() => this.credentials()?.accessToken ?? '');
  readonly refreshToken = computed(() => this.credentials()?.refreshToken ?? '');

  setCredentials(credentials: Credentials): void {
    localStorage.setItem(CREDENTIALS_KEY, btoa(JSON.stringify(credentials)));
    this.credentials.set(credentials);
  }

  getCredentials(): Credentials | null {
    return this.credentials();
  }

  clear(): void {
    localStorage.removeItem(CREDENTIALS_KEY);
    this.credentials.set(null);
  }

  signIn(credentials: { email: string; password: string }): Observable<boolean> {
    if (this.authenticated()) {
      return throwError(() => new Error('User is already logged in.'));
    }

    return this.apollo
      .mutate<{ oAuthCreateCredentials: Credentials }>({
        mutation: oAuthCreateCredentials,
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
          const credentials = response.data?.oAuthCreateCredentials;
          if (credentials) this.setCredentials(credentials);
          return of(true);
        }),
      );
  }

  signInUsingRefreshToken(): Observable<boolean> {
    return this.apollo
      .mutate<{ oAuthCreateCredentials: Credentials }>({
        mutation: oAuthCreateCredentials,
        variables: {
          payload: {
            refreshToken: this.refreshToken(),
            grantType: ClientGrantType.REFRESH_TOKEN,
          },
        },
      })
      .pipe(
        first(),
        switchMap((response) => {
          const credentials = response.data?.oAuthCreateCredentials;
          if (credentials) this.setCredentials(credentials);
          return of(true);
        }),
        catchError(() => {
          // refresh token rejected by backend, clear stale credentials
          this.clear();
          return of(false);
        }),
      );
  }

  signOut(): Observable<boolean> {
    this.clear();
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
    const access = this.accessToken();
    const refresh = this.refreshToken();

    if (!access || !refresh) {
      this.clear();
      return of(false);
    }

    if (isTokenExpired(refresh)) {
      this.clear();
      return of(false);
    }

    if (isTokenExpired(access)) {
      return this.signInUsingRefreshToken();
    }

    return of(true);
  }
}
