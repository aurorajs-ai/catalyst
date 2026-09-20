// Deep import of the subscriber's implementation file (not a barrel): it is a hand-written
// provider registered directly in IamModule, with no barrel entry of its own.
import { IamAccountUpdatedCacheInvalidatorSubscriber } from '@app/iam/account/application/update/subscribers/iam-account-updated-cache-invalidator.subscriber.js';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import type { Cache } from 'cache-manager';
import {
  ACCOUNT_CACHE_INVALIDATOR,
  type AuthenticatedAccount,
} from '../../../domain/ports/index.js';
import { AuthenticationCacheInvalidatorAdapter } from '../authentication-cache-invalidator.adapter.js';
import { buildJwtAccountCacheKey } from '../cache-key.js';

const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const CACHE_TTL_MS = 300_000; // mirrors LocalProviderAdapter's own CACHE_TTL_MS

/** Minimal in-memory stand-in for cache-manager's `Cache` — enough for get/set/del. */
class FakeCache {
  private readonly store = new Map<string, unknown>();

  async get<T>(key: string): Promise<T | undefined> {
    return this.store.get(key) as T | undefined;
  }

  async set(key: string, value: unknown): Promise<void> {
    this.store.set(key, value);
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }
}

describe('local-provider cache invalidation on iam.account.updated', () => {
  let cacheManager: Cache;
  let eventEmitter: EventEmitter2;

  beforeEach(async () => {
    // Real EventEmitterModule + real @OnEvent wiring: this proves the actual listener
    // registration works end to end, not a hand-rolled restatement of it.
    const moduleRef = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot()],
      providers: [
        { provide: CACHE_MANAGER, useClass: FakeCache },
        AuthenticationCacheInvalidatorAdapter,
        { provide: ACCOUNT_CACHE_INVALIDATOR, useExisting: AuthenticationCacheInvalidatorAdapter },
        IamAccountUpdatedCacheInvalidatorSubscriber,
      ],
    }).compile();

    await moduleRef.init();

    cacheManager = moduleRef.get(CACHE_MANAGER);
    eventEmitter = moduleRef.get(EventEmitter2);
  });

  it('AC #2: evicts the cached account on iam.account.updated, forcing the next validate() into a cache MISS instead of waiting out the 5-min TTL', async () => {
    const cacheKey = buildJwtAccountCacheKey(ACCOUNT_ID);
    const oldCachedAccount = {
      id: ACCOUNT_ID,
      dPermissions: { all: ['old.permission'] },
    } as unknown as AuthenticatedAccount;

    // (a) Seed the cache exactly like LocalProviderAdapter.validate() does on a cache miss.
    await cacheManager.set(cacheKey, oldCachedAccount, CACHE_TTL_MS);

    // (b) Sanity check: the OLD snapshot is what a concurrent request would still see.
    await expect(cacheManager.get(cacheKey)).resolves.toEqual(oldCachedAccount);

    // (c) The scope-narrowing update, shaped exactly like IamUpdateAccountByIdHandler's
    // @EmitEvent('iam.account.updated') emission (single IamAccount, no returnInputPayload).
    eventEmitter.emit('iam.account.updated', {
      payload: { id: ACCOUNT_ID, dPermissions: { all: [] } },
      meta: { timestamp: Date.now() },
    });

    // Let the async @OnEvent handler settle (EventEmitter2 dispatches async listeners
    // fire-and-forget by default; awaiting a microtask tick is enough since the handler's
    // own await chain is a single `cacheManager.del` call against the in-memory fake).
    await new Promise((resolve) => setImmediate(resolve));

    // (d) The next `validate()` call for this account is now forced into a cache MISS —
    // this is the exact mechanism AC #2 relies on to see the new scope immediately.
    await expect(cacheManager.get(cacheKey)).resolves.toBeUndefined();
  });
});
