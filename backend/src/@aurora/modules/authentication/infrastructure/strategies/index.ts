/**
 * Public sub-barrel for the authentication strategies folder.
 *
 * Exposes ONLY the artifact that crosses the module boundary: the cache-invalidator
 * adapter, wired to the `ACCOUNT_CACHE_INVALIDATOR` port by the @Global() BridgesModule.
 * The passport strategy and the concrete provider adapters (local-provider, aurora-hub)
 * are internal — registered by `authentication.module.ts` via relative imports — and must
 * NOT be surfaced here: `authentication` is a leaf module (HR-MODGRAPH-001) and this
 * surface stays intentionally bounded (HR-BARRELS-001).
 */
export * from './authentication-cache-invalidator.adapter.js';
