/** Minimal state of an access-token row: just what the guard needs to accept or reject a token. */
export interface AccessTokenState {
  accountId: string | null;
  isRevoked: boolean;
  expiresAt: string | null;
}

/**
 * Reads the persisted state of an access token by its id (the JWT `jti`). The guard calls it on
 * EVERY request: a signed token is only as valid as its row, so revocation takes effect on the
 * next request. Implementations must not cache.
 */
export interface IAccessTokenStateReader {
  findById(id: string): Promise<AccessTokenState | null>;
}
