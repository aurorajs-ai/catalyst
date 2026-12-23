import type { Observable } from 'rxjs';
import type { SignInOutcome, TwoFactorEnrollment, TwoFactorProof } from './authentication.types';

/**
 * Behavior-only authentication contract. The session state lives in `SessionStore`; adapters write
 * to it only what the backend answered.
 */
export abstract class AuthenticationService {
  /** Creates the hub session, or resolves `second-factor` with the step and challenge to continue with. */
  abstract signIn(credentials: { email: string; password: string }): Observable<SignInOutcome>;
  /** Second step of a sign-in: completes the hub session with a TOTP or recovery code. */
  abstract verifySecondFactor(challenge: string, proof: TwoFactorProof): Observable<boolean>;
  /** Forced enrollment, step 1: the secret and `otpauth://` URI for the challenge's user. */
  abstract startTwoFactorEnrollment(challenge: string): Observable<TwoFactorEnrollment>;
  /** Forced enrollment, step 2: confirms the first code, completes the session, returns the recovery codes. */
  abstract confirmTwoFactorEnrollment(challenge: string, code: string): Observable<string[]>;
  /**
   * Ends the session at the backend. It errors, and keeps the state, when the backend does not
   * confirm: the cookie is `HttpOnly`, so the session can still be alive.
   */
  abstract signOut(): Observable<boolean>;
  abstract signUp(user: { name: string; email: string; password: string }): Observable<boolean>;

  abstract forgotPassword(email: string): Observable<boolean>;
  abstract resetPassword(password: string, token: string): Observable<boolean>;

  /**
   * Whether the session is live; reads the backend once per page load. It errors when the state
   * cannot be read, which is not the same as `false`. MUST NOT navigate: it runs inside
   * `canActivate`.
   */
  abstract check(): Observable<boolean>;

  /**
   * Starts impersonating `accountId` at the backend and reloads the session-scoped state. Resolves
   * `false`, after telling the user why, when the identity did not change.
   */
  abstract impersonate(accountId: string): Observable<boolean>;
  /**
   * Ends the impersonation at the backend and reloads the session-scoped state. Idempotent. Emits
   * `true` only when the identity actually changed: callers MUST check it before they announce it.
   */
  abstract stopImpersonation(): Observable<boolean>;
}
