import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { environment } from 'environments/environment';
import { catchError, map, Observable, of, share, tap } from 'rxjs';
import { AuthenticationService } from '../authentication.service';
import type {
  SignInOutcome,
  TwoFactorEnrollment,
  TwoFactorProof,
  TwoFactorStep,
} from '../authentication.types';
import { BrowserSessionApi } from '../browser-session.api';
import { LandingResolverService } from '../landing-resolver.service';
import {
  sessionFailureOf,
  SessionRecoveryCoordinatorService,
} from '../session-recovery-coordinator.service';
import { SessionStore } from '../session-store.service';

@Injectable()
export class AuthenticationAuroraAdapterService extends AuthenticationService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(BrowserSessionApi);
  private readonly sessionStore = inject(SessionStore);
  private readonly landingResolver = inject(LandingResolverService);
  private readonly transloco = inject(TranslocoService);
  private readonly coordinator = inject(SessionRecoveryCoordinatorService);

  /** The one read of the session state that concurrent `check()` calls share. */
  private stateRead: Observable<boolean> | null = null;

  /**
   * Creates the hub session: `POST /o-auth/sign-in` answers 204 and sets the `hub_session` cookie
   * (hence `withCredentials`), or 200 `{ step, challenge }` when a second factor is still needed
   * (no cookie yet). The session store stays unchanged: the browser session starts when the
   * callback redeems the code of the next `/authorize`. A rejection surfaces as the
   * `HttpErrorResponse` (400 `invalid_grant`) for the form to render inline.
   */
  signIn(credentials: { email: string; password: string }): Observable<SignInOutcome> {
    return this.http
      .post<{ step: TwoFactorStep; challenge: string } | null>(
        `${environment.api.rest}/o-auth/sign-in`,
        { username: credentials.email, password: credentials.password },
        { withCredentials: true },
      )
      .pipe(
        map((body): SignInOutcome =>
          body?.challenge
            ? { status: 'second-factor', step: body.step, challenge: body.challenge }
            : { status: 'signed-in' },
        ),
      );
  }

  /** 204 sets the `hub_session` cookie; a refusal (`invalid_code`, `two_factor_locked`, `invalid_challenge`) surfaces as the `HttpErrorResponse`. */
  verifySecondFactor(challenge: string, proof: TwoFactorProof): Observable<boolean> {
    return this.http
      .post(
        `${environment.api.rest}/o-auth/sign-in/two-factor`,
        { challenge, ...proof },
        { withCredentials: true },
      )
      .pipe(map(() => true));
  }

  startTwoFactorEnrollment(challenge: string): Observable<TwoFactorEnrollment> {
    return this.http
      .post<TwoFactorEnrollment>(
        `${environment.api.rest}/o-auth/sign-in/two-factor/enrollment`,
        { challenge },
        { withCredentials: true },
      )
      .pipe(map(({ otpauthUri, secret }) => ({ otpauthUri, secret })));
  }

  /** On success the answer also sets the `hub_session` cookie; the recovery codes are shown once. */
  confirmTwoFactorEnrollment(challenge: string, code: string): Observable<string[]> {
    return this.http
      .post<{ recoveryCodes: string[] }>(
        `${environment.api.rest}/o-auth/sign-in/two-factor/enrollment/confirmation`,
        { challenge, code },
        { withCredentials: true },
      )
      .pipe(map(({ recoveryCodes }) => recoveryCodes));
  }

  /** The state is cleared also after a failure: the user never stays signed in on the client. */
  signOut(): Observable<boolean> {
    return this.api.logout().pipe(
      catchError(() => of(null)),
      tap(() => this.sessionStore.clear()),
      map(() => true),
    );
  }

  signUp(user: { name: string; email: string; password: string }): Observable<boolean> {
    // TODO: implement with actual mutation
    return of(true);
  }

  /** Always answers 200 `true`, whether or not the email exists; the emailed link is built server-side. */
  forgotPassword(email: string): Observable<boolean> {
    return this.http
      .post(`${environment.api.rest}/iam/user/forgot-password`, { email })
      .pipe(map(() => true));
  }

  /** A refused token surfaces as an `HttpErrorResponse` whose body carries the `translation` key. */
  resetPassword(password: string, token: string): Observable<boolean> {
    return this.http
      .post(`${environment.api.rest}/iam/user/reset-password`, { token, password })
      .pipe(map(() => true));
  }

  check(): Observable<boolean> {
    if (this.sessionStore.isLoaded()) return of(this.sessionStore.authenticated());

    // `share()` starts over after an error, so the next call reads again.
    this.stateRead ??= this.api.state().pipe(
      tap((state) => this.sessionStore.set(state)),
      map((state) => state.isAuthenticated),
      share(),
    );
    return this.stateRead;
  }

  impersonate(accountId: string): Observable<boolean> {
    const sentKey = this.sessionStore.identityKey();

    return this.api.impersonate(accountId).pipe(
      tap((state) => {
        this.sessionStore.set(state);
        this.reloadSession();
      }),
      map(() => true),
      catchError((error: unknown) => {
        this.report(error, sentKey, 'SomethingWentWrong');
        return of(false);
      }),
    );
  }

  stopImpersonation(): Observable<boolean> {
    const sentKey = this.sessionStore.identityKey();

    return this.api.stopImpersonation().pipe(
      map((state) => {
        this.sessionStore.set(state);
        // The same key is the same identity: the session was not impersonated.
        if (state.identityKey === sentKey) return false;

        this.reloadSession();
        return true;
      }),
      catchError((error: unknown) => {
        this.report(error, sentKey, 'navigation.Impersonation.NotEndedNotice');
        return of(false);
      }),
    );
  }

  /** A session failure goes to its owner; any other refusal shows its translation key. */
  private report(error: unknown, sentKey: string | null, fallbackKey: string): void {
    const response = error instanceof HttpErrorResponse ? error : null;
    const body = response?.error as { error?: string; translation?: string } | null | undefined;
    const failure = sessionFailureOf(response?.status, body?.error);

    if (failure) this.coordinator.handle(failure, sentKey);
    else toast.error(this.transloco.translate(body?.translation ?? fallbackKey));
  }

  /**
   * Reloads the current account and its permissions for the new identity and lands on a route of
   * it. The resolver owns `CurrentAccountService.load()`: a second call here would race it.
   */
  private reloadSession(): void {
    this.landingResolver.apply(null);
  }
}
