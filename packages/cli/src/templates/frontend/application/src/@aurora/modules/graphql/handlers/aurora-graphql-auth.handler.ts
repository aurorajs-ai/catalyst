import { inject, Injector } from '@angular/core';
import { Router } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { toast } from '@spartan-ng/brain/sonner';
import { environment } from 'environments/environment';
import { finalize, firstValueFrom } from 'rxjs';
import { AuthenticationService } from '../../authentication/shared/authentication.service';
import { TokenStore } from '../../authentication/shared/token-store.service';
import type { GraphQLAuthHandler } from '../graphql.types';

// Operations authenticated as the CLIENT (HTTP Basic, RFC 6749 §2.3.1 / RFC 7009 §2.1) rather
// than as the user (Bearer): login (no session yet) and logout/revocation (client-authenticated).
// Exported so the Apollo link's refresh scope guard shares one source of truth.
export const BASIC_AUTH_OPERATIONS = ['oAuthCreateToken', 'oAuthRevokeToken'];

// Shared Basic-credentials header for the client-authenticated operations. Used by both the
// DI-less default and the DI-aware factory below so the logic lives in one place.
function basicAuthorizationHeader(operationName: string | null): string | null {
  if (operationName && BASIC_AUTH_OPERATIONS.includes(operationName)) {
    return `Basic ${btoa(environment.oAuth.applicationCode + ':' + environment.oAuth.applicationSecret)}`;
  }
  return null;
}

/**
 * DI-less default handler bound to the GRAPHQL_AUTH_HANDLER token's `factory`. It cannot reach
 * AuthenticationService, so it can never refresh (`tryRefresh` → false) and its `handleUnauthorized`
 * is a no-op warn. The real, DI-aware handler is provided by `provideApollo()` via
 * `auroraGraphqlAuthHandlerFactory`; this default only applies if the token is used without it.
 */
export const auroraGraphqlAuthHandler: GraphQLAuthHandler = {
  async getAuthorizationHeader(operationName: string | null): Promise<string | null> {
    return basicAuthorizationHeader(operationName);
  },
  tryRefresh(): Promise<boolean> {
    return Promise.resolve(false);
  },
  handleUnauthorized(): void {
    console.warn('[GraphQL] Unauthorized request — no auth handler configured');
  },
  handleImpersonationExpiry(): void {
    console.warn('[GraphQL] Impersonation expired — no auth handler configured');
  },
};

/**
 * DI-aware GraphQL auth handler — the framework default wired by `provideApollo()`.
 *
 * It resolves `AuthenticationService` / `Router` LAZILY through the captured `Injector` (only when
 * a refresh or sign-out is actually needed), so the Apollo client never acquires a construction-time
 * dependency on `AuthenticationService` — avoiding the `Apollo ↔ AuthenticationService ↔ Apollo`
 * cycle the `TokenStore` split exists to prevent. `TokenStore` has zero Apollo dependency, so it is
 * safe to inject eagerly. Lives beside the port/default here (not in `authentication`) because
 * `graphql` already depends on `authentication`, never the reverse.
 */
export function auroraGraphqlAuthHandlerFactory(): GraphQLAuthHandler {
  const injector = inject(Injector);
  const tokenStore = inject(TokenStore);

  // Single-flight refresh: one shared in-flight promise. Concurrent access-expiry 401s await the
  // same promise and all retry once it settles; cleared on settle so a later expiry refreshes anew.
  let inFlightRefresh: Promise<boolean> | null = null;

  // Coalesce concurrent sign-outs: N operations failing the refresh at once must trigger ONE
  // signOut + redirect, not N (which would fire N oAuthRevokeToken mutations + N navigations).
  // Reset on settle so a later session can still sign out.
  let signingOut = false;

  // Ends the session and bounces to sign-in. Shared by `handleUnauthorized` and by the
  // impersonation-expiry path when there is no stashed session left to restore; extracted so the
  // latter cannot depend on `this` (Apollo may invoke handler methods detached from the object).
  const signOutAndRedirect = (): void => {
    if (signingOut) return;
    signingOut = true;
    const router = injector.get(Router);
    injector
      .get(AuthenticationService)
      .signOut()
      .pipe(finalize(() => (signingOut = false)))
      .subscribe({
        next: () => void router.navigate(['/auth/sign-in']),
        error: () => void router.navigate(['/auth/sign-in']),
      });
  };

  return {
    async getAuthorizationHeader(operationName: string | null): Promise<string | null> {
      return basicAuthorizationHeader(operationName);
    },

    tryRefresh(): Promise<boolean> {
      // No refresh token → nothing to refresh; route straight to sign-out.
      if (!tokenStore.refreshToken()) {
        return Promise.resolve(false);
      }

      inFlightRefresh ??= firstValueFrom(
        injector.get(AuthenticationService).signInUsingRefreshToken(),
      )
        // signInUsingRefreshToken() already maps a rejected refresh to `false` (and clears
        // credentials); this catch is a defensive backstop.
        .catch(() => false)
        .finally(() => {
          inFlightRefresh = null;
        });

      return inFlightRefresh;
    },

    handleUnauthorized(): void {
      // Refresh failed or unavailable: end the session and bounce to sign-in. signOut() guarantees
      // a local credential clear (best-effort server revoke via finalize); navigate regardless.
      // Coalesce concurrent callers (N failed ops) into a single signOut + redirect.
      signOutAndRedirect();
    },

    handleImpersonationExpiry(): void {
      // The impersonation token has no refresh token (design D4), so a normal refresh/sign-out
      // must never run here — it would sign the OPERATOR out of their own stacked session, not
      // just end the impersonation. `stopImpersonation()` restores the operator's session and
      // navigates; the toast informs them the impersonation ended (frontend-account-impersonation
      // delta spec, "Expiry of the impersonation credential" requirement).
      //
      // Coalesce concurrent expiries — N operations failing at once against the same impersonated
      // session must produce ONE rollback and ONE notice. The state itself is the latch: the
      // rollback below is SYNCHRONOUS (no network call — design D4), so by the time the second
      // callback arrives the active credential is already the operator's own and there is nothing
      // left to unwind. Timing-independent (unlike a boolean reset in `finalize()`, which is back
      // to `false` before the next callback runs) and self-resetting (a LATER impersonation flips
      // it true again, so its own expiry still rolls back). It also covers the operator ending the
      // impersonation by hand while an operation was in flight: no spurious second notice.
      if (!tokenStore.isImpersonating()) return;

      // No stash left to restore (another tab signed out, or the entry was removed by hand):
      // rolling back would dead-end — `endImpersonation()` no-ops, the expired token stays active,
      // `isImpersonating()` stays true (the expired token still carries the actor claim), and
      // every later operation would re-enter here. With no operator session to return to, this IS
      // the end of the session, so take the normal unauthorized path.
      if (!tokenStore.hasStashedSession()) {
        signOutAndRedirect();
        return;
      }

      const transloco = injector.get(TranslocoService);
      injector
        .get(AuthenticationService)
        .stopImpersonation()
        .subscribe(() => {
          toast.info(transloco.translate('navigation.Impersonation.ExpiredNotice'));
        });
    },
  };
}
