import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Apollo } from 'apollo-angular';
import { first, Observable, of, switchMap, throwError } from 'rxjs';
import { ClientGrantType, type Credentials } from '../../authentication.types';
import { oAuthCreateCredentials } from '../../data-access/authentication.graphql';
import { AuthenticationService } from '../authentication.service';

const CREDENTIALS_KEY = 'credentials';

@Injectable()
export class AuthenticationAuroraAdapterService extends AuthenticationService {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);

  private readonly credentials = signal<Credentials | null>(this.readCredentials());

  readonly authenticated = computed(() => this.credentials() !== null);
  readonly accessToken = computed(() => this.credentials()?.accessToken ?? '');
  readonly refreshToken = computed(() => this.credentials()?.refreshToken ?? '');

  private readCredentials(): Credentials | null {
    const raw = localStorage.getItem(CREDENTIALS_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(atob(raw));
    } catch {
      return null;
    }
  }

  private isTokenExpired(token: string): boolean {
    if (!token) return true;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return payload.exp * 1000 < Date.now();
    } catch {
      return true;
    }
  }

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

    // TODO: replace with actual oAuthCreateCredentials mutation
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
          const creds = response.data?.oAuthCreateCredentials;
          if (creds) this.setCredentials(creds);
          return of(true);
        }),
      );
  }

  signInUsingRefreshToken(): Observable<boolean> {
    // TODO: replace with actual oAuthCreateCredentials mutation
    return this.apollo
      .mutate<{ oAuthCreateCredentials: Credentials }>({
        mutation: null!, // oAuthCreateCredentials mutation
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
          const creds = response.data?.oAuthCreateCredentials;
          if (creds) this.setCredentials(creds);
          return of(true);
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

    if (this.isTokenExpired(refresh)) {
      this.clear();
      return of(false);
    }

    if (this.isTokenExpired(access)) {
      return this.signInUsingRefreshToken();
    }

    return of(true);
  }
}
