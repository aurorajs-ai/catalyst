/**
 * Hub session lifecycle: sign + verify the hub_session cookie JWT and verify
 * access tokens (used to revoke a token and to authenticate WebSocket handshakes).
 *
 * Grouped in a dedicated port because these three operations belong to the same
 * concern — managing the authenticated session on the hub side — and are injected
 * by the same consumers (OAuthHubSessionService, which backs the sign-in and authorize
 * endpoints, and OAuthRevokeTokenService).
 *
 * Separated from IJwtSigner, which is purely about issuing OAuth access/refresh
 * tokens, to keep each port's surface area minimal and its responsibility singular.
 *
 * Both token kinds share one RS256 key; each verifier checks the JOSE header `typ`, so a hub
 * session cookie is never accepted as an access token nor the other way round.
 */
export interface IHubSessionManager {
  /**
   * Signs the hub_session JWT (RS256, header `typ: hub-session+jwt`) with `sub` = accountId and
   * `jti` = the id of the `o_auth_session` row. `exp` is `expiresAt` in whole seconds: the caller
   * owns the session lifetime (it is the row's `expires_at` too), the signer never recomputes it.
   */
  signHubSession(sessionId: string, accountId: string, expiresAt: Date): string;

  /**
   * Verifies a hub_session JWT and returns its session row id and account id, or null when
   * invalid, expired, or of another token kind.
   */
  verifyHubSession(token: string): { sessionId: string; accountId: string } | null;

  /**
   * Verifies an access JWT (signature, issuer, `typ: at+jwt`) and returns its `jti`, account id,
   * issuing client (`client_id` claim = the application code the token was issued to), audience
   * (`aud`, null when absent) and actor id (`act.sub`, null on a normal token), or null on failure. Only the token itself is verified:
   * whether its row is still live is the caller's check.
   */
  verifyAccessToken(token: string): {
    jti: string;
    accountId: string;
    clientId: string | null;
    audience: string | null;
    actorId: string | null;
  } | null;
}
