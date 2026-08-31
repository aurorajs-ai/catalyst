import type { Observable } from 'rxjs';

/**
 * Behavior-only authentication contract. Token state (accessToken,
 * refreshToken, authenticated, credentials I/O) lives in `TokenStore`.
 * Concrete adapters inject both `TokenStore` and any required transport
 * (e.g. Apollo) and delegate state mutations to the store.
 */
export abstract class AuthenticationService {
  abstract signIn(credentials: { email: string; password: string }): Observable<boolean>;
  abstract signInUsingRefreshToken(): Observable<boolean>;
  abstract signOut(): Observable<boolean>;
  abstract signUp(user: { name: string; email: string; password: string }): Observable<boolean>;

  abstract forgotPassword(email: string, origin?: string): Observable<boolean>;
  abstract resetPassword(password: string, token: string): Observable<boolean>;

  abstract check(): Observable<boolean>;

  /**
   * Starts impersonating `accountId`: mints a short-lived, non-renewable access token on behalf
   * of the target account, stacks it over the operator's own session (`TokenStore.beginImpersonation`),
   * and re-materializes session-scoped state. Resolves `false` (session untouched) on any failure —
   * a veto refusal, a network error, or a malformed response.
   */
  abstract impersonate(accountId: string): Observable<boolean>;
  /**
   * Ends the active impersonation: restores the operator's own stashed session
   * (`TokenStore.endImpersonation`) and re-materializes session-scoped state. No network call —
   * an impersonation access token cannot be revoked server-side before it expires (design D4).
   * Safe to call when no impersonation is active (idempotent, mirrors `TokenStore.endImpersonation`).
   */
  abstract stopImpersonation(): Observable<boolean>;
}
