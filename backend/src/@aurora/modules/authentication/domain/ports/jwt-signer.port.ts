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
   * Claim set per RFC 9068: `sub` is the account, `jti` the id of the persisted access-token row
   * (the guard reads that row on every request), `clientId` the requesting application code
   * (emitted as both `client_id` and `aud`). `act.sub` (RFC 8693) is present only on an
   * impersonation token and is forwarded only when set, never as `act: undefined`.
   * `ttlSeconds` overrides `JWT_ACCESS_TTL_SECONDS` for one call without disturbing it for the next.
   */
  signAccess(
    payload: { sub: string; jti: string; clientId: string; act?: { sub: string } },
    options?: { ttlSeconds?: number },
  ): Promise<SignedToken>;
  signRefresh(): Promise<SignedToken>;
}
