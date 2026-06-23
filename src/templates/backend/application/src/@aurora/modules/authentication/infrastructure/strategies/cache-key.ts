/**
 * Shared cache-key builder for the JWT account cache.
 *
 * Both strategy adapters (LocalProviderAdapter, AuroraHubConsumerAdapter) write to this
 * key on successful authentication. The AuthenticationCacheInvalidatorAdapter reads it
 * on logout to delete the entry. A single definition here ensures all three sides stay
 * in sync — no inline string literals, no third copy.
 */
export const buildJwtAccountCacheKey = (accountId: string): string => `jwt-account:${accountId}`;
