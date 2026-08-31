export interface SignedToken {
  token: string;
  expiresAt: Date;
}

/**
 * OAuth token issuance: signs access and refresh tokens using the RS256 key pair.
 *
 * Hub session management (signHubSession / verifyHubSession / verifyAccessToken)
 * has been moved to IHubSessionManager to keep each port's surface area minimal.
 */
export interface IJwtSigner {
  /**
   * `act` (RFC 8693 §4.1-inspired "actor" claim) and `ttlSeconds` are both optional so the three
   * normal grant services compile and behave unchanged — their tokens keep exactly four claims.
   * `act` is forwarded only when present (never emitted as `act: undefined`); `ttlSeconds`
   * overrides `JWT_ACCESS_TTL_SECONDS` for one call without disturbing it for the next.
   */
  signAccess(
    payload: { aci: string; act?: { aci: string } },
    options?: { ttlSeconds?: number },
  ): Promise<SignedToken>;
  signRefresh(): Promise<SignedToken>;
}
