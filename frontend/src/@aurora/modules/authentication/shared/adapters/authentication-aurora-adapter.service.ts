import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { Apollo } from 'apollo-angular';
import { catchError, finalize, first, map, Observable, of, switchMap, throwError } from 'rxjs';
import {
  oAuthCreateImpersonateToken,
  oAuthCreateToken,
  oAuthRevokeToken,
} from '../../data-access/authentication.graphql';
import { isTokenExpired } from '../authentication';
import { AuthenticationService } from '../authentication.service';
import { ClientGrantType, type OAuthTokens } from '../authentication.types';
import { CurrentAccountService } from '../current-account.service';
import { TokenStore } from '../token-store.service';

/** Response shape of `oAuthCreateImpersonateToken` — deliberately no `refreshToken` (design D4). */
interface OAuthImpersonateTokens {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

@Injectable()
export class AuthenticationAuroraAdapterService extends AuthenticationService {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  private readonly tokenStore = inject(TokenStore);
  private readonly currentAccount = inject(CurrentAccountService);
  private readonly transloco = inject(TranslocoService);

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
        // Suppress the global toast for invalid_grant: the login form renders the error inline.
        context: { skipGlobalErrors: ['invalid_grant'] },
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
        // Suppress the global toast for invalid_grant on refresh failures: this call
        // runs transparently mid-session (triggered by the auth guard or apollo link retry),
        // so an expired/revoked refresh token should NOT surface a confusing toast — the
        // catchError below handles it by clearing credentials and returning false.
        context: { skipGlobalErrors: ['invalid_grant'] },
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
    // Signing out DURING an impersonated session must revoke the OPERATOR's refresh token: the
    // active impersonation credential has none (design D4), and the operator's own token is
    // reachable only through the stash that `clear()` is about to delete — so reading
    // `refreshToken()` straight off the active credential would silently skip the revocation and
    // leave a session the user believes they ended valid until it expires. Unwinding the stack
    // first keeps ONE revocation path instead of two.
    if (this.tokenStore.isImpersonating() && this.tokenStore.hasStashedSession()) {
      this.tokenStore.endImpersonation();
    }

    const refreshToken = this.tokenStore.refreshToken();

    // No session to revoke server-side — just clear locally.
    if (!refreshToken) {
      this.tokenStore.clear();
      return of(true);
    }

    // Best-effort server-side revocation (RFC 7009). The refresh token (read BEFORE clearing)
    // travels in the payload; the client Basic credentials are attached per-operation by
    // `auroraGraphqlAuthHandler`. Local credentials are cleared regardless of the outcome (finalize)
    // so a network/server failure never leaves the user in a logged-in client state.
    return this.apollo
      .mutate<{ oAuthRevokeToken: boolean }>({
        mutation: oAuthRevokeToken,
        variables: { payload: { token: refreshToken } },
      })
      .pipe(
        catchError(() => of(null)),
        finalize(() => this.tokenStore.clear()),
        map(() => true),
      );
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

    if (!access) {
      this.tokenStore.clear();
      return of(false);
    }

    // An impersonation credential is access-token-only and non-renewable by design (D4), so the
    // "no refresh token ⇒ no session" rule below MUST NOT apply to it: applying it would clear()
    // on the first navigation of an impersonated session, and clear() wipes BOTH slots — signing
    // the operator out and destroying the only copy of their own stashed session.
    if (this.tokenStore.isImpersonating()) {
      // Still valid: an impersonated session lives exactly as long as its access token.
      if (!isTokenExpired(access)) return of(true);

      // Expired with nothing to roll back to (another tab signed out, or the stash entry was
      // removed by hand): there is no operator session to restore, so this IS the end of the
      // session — clear and let the guard bounce to sign-in.
      if (!this.tokenStore.hasStashedSession()) {
        this.tokenStore.clear();
        return of(false);
      }

      // Expired: unwind to the operator's own session instead of ending the session altogether
      // (frontend-account-impersonation delta spec, "Expiry of the impersonation credential").
      // The GraphQL error link covers expiry detected on a failed operation; this covers expiry
      // detected by a route guard, where no request has failed yet.
      //
      // C9: reloading the current account is as mandatory here as on the `stopImpersonation()`
      // path. Without it the credential is the operator's while `CurrentAccountService` still
      // holds the TARGET's account (displayName, email, permissions) and the header badge has
      // disappeared (`isImpersonating()` is now false) — the operator would browse with the
      // target's identity rendered in the shell and a sidebar filtered by the target's
      // permissions, unwarned, until a full reload.
      //
      // This path deliberately reloads WITHOUT the `router.navigate(['/'])` that
      // `reMaterializeSession()` performs: `check()` runs inside a route guard, so navigating here
      // would cancel the very navigation the guard is resolving. The delta spec requires that
      // navigation to proceed ("Expiry detected while navigating rolls back instead of bouncing to
      // sign-in"); the explicit start/stop transitions have no in-flight navigation to respect.
      this.tokenStore.endImpersonation();
      this.currentAccount.load();
      toast.info(this.transloco.translate('navigation.Impersonation.ExpiredNotice'));
      // Re-entrant by design and provably bounded: `endImpersonation` CONSUMES the single stash
      // slot, and refilling it requires a new impersonation (a network call), so the recursive
      // pass either evaluates a normal session or finds no stash and stops.
      return this.check();
    }

    const refresh = this.tokenStore.refreshToken();

    if (!refresh) {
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

  impersonate(accountId: string): Observable<boolean> {
    return this.apollo
      .mutate<{ oAuthCreateImpersonateToken: OAuthImpersonateTokens }>({
        mutation: oAuthCreateImpersonateToken,
        variables: { payload: { targetAccountId: accountId } },
      })
      .pipe(
        switchMap((response) => {
          const next = response.data?.oAuthCreateImpersonateToken;
          if (!next) return of(false);

          // Security finding F7: `beginImpersonation` can REFUSE the swap (an occupied origin
          // slot — a stale stash from a crashed tab, a second concurrent attempt, a hand-edited
          // localStorage entry). The mutation already succeeded server-side at this point, but
          // the ACTIVE credentials are still the operator's own token: re-materializing/navigating
          // regardless would make the operator believe they switched while every request still
          // carries their own privileges. Surface the refusal instead — no navigation, no reload
          // of session-scoped state, and a toast (this local refusal never touches the GraphQL
          // error link, so nothing else would tell the operator).
          const started = this.tokenStore.beginImpersonation({ accessToken: next.accessToken });
          if (!started) {
            toast.error(this.transloco.translate('navigation.Impersonation.SwapRefusedNotice'));
            return of(false);
          }

          this.reMaterializeSession();
          return of(true);
        }),
        // A veto refusal or network error must leave the operator's own session untouched.
        catchError(() => of(false)),
      );
  }

  stopImpersonation(): Observable<boolean> {
    // Reports whether the rollback ACTUALLY happened, mirroring `beginImpersonation`'s boolean
    // (security finding F7 / C10). `endImpersonation()` is a silent no-op with an empty stash, so a
    // hardcoded `true` made every caller announce a return to the operator's own session while the
    // active credential was still the impersonation token and the indicator was still visible.
    if (!this.tokenStore.hasStashedSession()) return of(false);

    // No network call: an impersonation access token cannot be revoked server-side before it
    // expires (design D4) — rollback is purely a client-side credential swap.
    this.tokenStore.endImpersonation();
    this.reMaterializeSession();
    return of(true);
  }

  /**
   * Re-materializes session-scoped state after a credential swap (start or end of an
   * impersonation): reloads the current account (and therefore its permissions, which the
   * sidebar/nav already render reactively) and navigates to a route the new session is
   * guaranteed to be permitted to open.
   *
   * Deliberately does NOT rely on `AuthenticatedInitializerRunner`'s `false → true` edge
   * detection on `TokenStore.authenticated()`: a straight credential swap keeps `authenticated()`
   * `true` throughout, and Angular's signal-effect scheduler coalesces same-tick writes, so an
   * artificial clear-then-set would not reliably re-trigger it. Calling `CurrentAccountService`
   * directly — already co-located in `authentication/shared/` — is the direct, reliable
   * equivalent.
   */
  private reMaterializeSession(): void {
    this.currentAccount.load();
    void this.router.navigate(['/']);
  }
}
