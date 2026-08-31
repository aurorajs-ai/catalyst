import { computed, Injectable, signal } from '@angular/core';
import {
  CREDENTIALS_KEY,
  getActorAccountId,
  ORIGIN_CREDENTIALS_KEY,
  readCredentials,
  readStoredCredentials,
} from './authentication';
import type { OAuthTokens } from './authentication.types';

/**
 * Holds the credentials/accessToken/refreshToken signals and owns the
 * localStorage I/O for the authentication session. Deliberately has zero
 * Apollo dependency so it can be injected by the Apollo factory without
 * creating the apolloFactory ↔ AuthenticationService ↔ Apollo cycle.
 *
 * State writers (`signIn`, `signOut`, etc.) live on `AuthenticationService`
 * and delegate to this store. Read-only consumers (route guards, components
 * that gate UI on `authenticated`, the Apollo factory's `SetContextLink`)
 * inject this store directly.
 *
 * ## Credential stack (impersonation)
 *
 * `beginImpersonation`/`endImpersonation` add a SECOND slot (`originCredentials`) so an
 * operator's own session can be stashed behind an impersonated one and restored later.
 * `isImpersonating` deliberately derives from the ACTIVE access token's actor claim (`act.aci`),
 * never from the presence of the stash — the stash is UX state that can go stale (another tab, a
 * hand-edited localStorage entry); the token is the only authority.
 */
@Injectable()
export class TokenStore {
  private readonly _credentials = signal<OAuthTokens | null>(readCredentials());
  private readonly _originCredentials = signal<OAuthTokens | null>(
    readStoredCredentials(ORIGIN_CREDENTIALS_KEY),
  );

  readonly authenticated = computed(() => this._credentials() !== null);
  readonly accessToken = computed(() => this._credentials()?.accessToken ?? '');
  readonly refreshToken = computed(() => this._credentials()?.refreshToken ?? '');
  readonly isImpersonating = computed(() => getActorAccountId(this.accessToken()) !== null);
  /**
   * `true` iff the origin slot holds a session to roll back to. Read it BEFORE deciding to unwind
   * an impersonation: `isImpersonating()` says "the ACTIVE token is impersonated", which stays
   * `true` after a no-op `endImpersonation()`, so a caller that unwinds blindly with an empty
   * stash dead-ends on the same expired token. It is UX state, never an authorization signal —
   * `isImpersonating` must keep deriving from the token, not from this.
   */
  readonly hasStashedSession = computed(() => this._originCredentials() !== null);

  setCredentials(credentials: OAuthTokens): void {
    localStorage.setItem(CREDENTIALS_KEY, btoa(JSON.stringify(credentials)));
    this._credentials.set(credentials);
  }

  getCredentials(): OAuthTokens | null {
    return this._credentials();
  }

  clear(): void {
    localStorage.removeItem(CREDENTIALS_KEY);
    localStorage.removeItem(ORIGIN_CREDENTIALS_KEY);
    this._credentials.set(null);
    this._originCredentials.set(null);
  }

  /**
   * Stashes the currently active credentials into the origin slot, then installs `credentials`
   * as the active session. Refuses (no-op) when the origin slot is already occupied, so a nested
   * call can never overwrite and lose the operator's real session (mirrors backend veto V2).
   *
   * Returns `true` when the swap happened, `false` when it was refused. Security finding F7: the
   * caller MUST check this — a refused swap leaves the ACTIVE credentials as the operator's own
   * (unswitched) token, so blindly proceeding as if the swap succeeded (re-materializing session
   * state, navigating away) would make the operator believe they act as the target while every
   * request still carries their own privileges.
   */
  beginImpersonation(credentials: OAuthTokens): boolean {
    if (this._originCredentials() !== null) return false;

    const current = this._credentials();
    if (current) {
      localStorage.setItem(ORIGIN_CREDENTIALS_KEY, btoa(JSON.stringify(current)));
      this._originCredentials.set(current);
    }

    this.setCredentials(credentials);
    return true;
  }

  /**
   * Restores the stashed origin credentials as the active session and empties the origin slot.
   * A no-op when no stash exists.
   */
  endImpersonation(): void {
    const origin = this._originCredentials();
    if (!origin) return;

    localStorage.removeItem(ORIGIN_CREDENTIALS_KEY);
    this._originCredentials.set(null);
    this.setCredentials(origin);
  }
}
