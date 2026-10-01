/**
 * Shared cache-key builder for the JWT account cache.
 *
 * `LocalProviderAdapter` (the hub) writes the account-keyed entry on successful authentication;
 * `AuthenticationCacheInvalidatorAdapter` reads that key on account updates to delete the entry.
 * A single definition here keeps both sides in sync — no inline string literals.
 */
export const buildJwtAccountCacheKey = (accountId: string): string => `jwt-account:${accountId}`;

/**
 * Satellite variant, keyed by the access token's `jti` instead of the account id. A satellite
 * cannot read the hub's token rows, so revocation reaches it only when its cache entry expires;
 * keying by `jti` means a revoked token cannot stay alive on an entry that a sibling token of the
 * same account refreshed. Used by `AuroraHubConsumerAdapter` only — the hub's invalidator evicts
 * the account-keyed entry, which a satellite never reads.
 */
export const buildJwtTokenCacheKey = (jti: string): string => `jwt-token-account:${jti}`;

/**
 * TTL of both account cache entries (5 min). For a satellite it is also the bound within which a
 * hub revocation reaches it.
 */
export const CACHE_TTL_MS = 300_000;
