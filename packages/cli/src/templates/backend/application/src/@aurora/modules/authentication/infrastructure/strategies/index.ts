/**
 * Public sub-barrel for the authentication strategies folder.
 *
 * Exposes ONLY what crosses the module boundary: the cache-invalidator adapter, wired to the
 * `ACCOUNT_CACHE_INVALIDATOR` port by the @Global() BridgesModule, the two credential checks
 * that WebSocket gateways call (access-token liveness and browser session), the identity-key
 * comparison, and the extractor for the code that forwards the token of a request.
 * The passport strategy and the concrete provider adapters (local-provider, aurora-hub)
 * are internal — registered by `authentication.module.ts` via relative imports (the local
 * defaults, by `@config/authentication`) — and must
 * NOT be surfaced here: `authentication` is a leaf module (HR-MODGRAPH-001) and this
 * surface stays intentionally bounded (HR-BARRELS-001).
 */
export { extractAccessToken } from './access-token-extractor.js';
export * from './access-token-liveness.service.js';
export * from './audience-confinement.service.js';
export * from './authentication-cache-invalidator.adapter.js';
export * from './browser-session-credential.service.js';
export * from './is-same-identity-key.js';
