import type { Signal } from '@angular/core';
import type { Observable } from 'rxjs';

import type { Credentials } from '../authentication.types';

export abstract class AuthenticationService {
  abstract readonly authenticated: Signal<boolean>;
  abstract readonly accessToken: Signal<string>;
  abstract readonly refreshToken: Signal<string>;

  abstract setCredentials(credentials: Credentials): void;
  abstract getCredentials(): Credentials | null;
  abstract clear(): void;

  abstract signIn(credentials: { email: string; password: string }): Observable<boolean>;
  abstract signInUsingRefreshToken(): Observable<boolean>;
  abstract signOut(): Observable<boolean>;
  abstract signUp(user: { name: string; email: string; password: string }): Observable<boolean>;

  abstract forgotPassword(email: string, origin?: string): Observable<boolean>;
  abstract resetPassword(password: string, token: string): Observable<boolean>;

  abstract check(): Observable<boolean>;
}
