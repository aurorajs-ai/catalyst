import { Injectable, signal } from '@angular/core';
import { Observable, of } from 'rxjs';

import type { Credentials } from '../../authentication.types';
import { AuthenticationService } from '../authentication.service';

@Injectable()
export class AuthenticationDisabledService extends AuthenticationService {
  readonly authenticated = signal(false);
  readonly accessToken = signal('');
  readonly refreshToken = signal('');

  setCredentials(): void {
    /* noop */
  }

  getCredentials(): Credentials | null {
    return null;
  }

  clear(): void {
    /* noop */
  }

  signIn(): Observable<boolean> {
    return of(true);
  }

  signInUsingRefreshToken(): Observable<boolean> {
    return of(true);
  }

  signOut(): Observable<boolean> {
    return of(true);
  }

  signUp(): Observable<boolean> {
    return of(true);
  }

  forgotPassword(): Observable<boolean> {
    return of(true);
  }

  resetPassword(): Observable<boolean> {
    return of(true);
  }

  check(): Observable<boolean> {
    return of(true);
  }
}
