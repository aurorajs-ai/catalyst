/**
 * Unit tests for AuthenticationCacheInvalidatorAdapter.
 *
 * TDD — this spec was written BEFORE the implementation existed (red phase).
 * The test must FAIL when the adapter does not exist and PASS after it is created.
 *
 * What we assert:
 *   - invalidate(accountId) calls cacheManager.del('jwt-account:<accountId>')
 *     with the exact key built by buildJwtAccountCacheKey — NOT a hardcoded string.
 *   - The call is idempotent: calling del on a missing key does not throw
 *     (cache-manager's del is a no-op when the key is absent).
 *
 * ESM break: CACHE_MANAGER is a plain string token from @nestjs/cache-manager;
 * no ESM issues here. We provide it directly as a mock object literal.
 */

import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Test } from '@nestjs/testing';
import { AuthenticationCacheInvalidatorAdapter } from './authentication-cache-invalidator.adapter.js';
import { buildJwtAccountCacheKey } from './cache-key.js';

describe('AuthenticationCacheInvalidatorAdapter', () => {
  let adapter: AuthenticationCacheInvalidatorAdapter;
  const cacheManager = { del: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthenticationCacheInvalidatorAdapter,
        { provide: CACHE_MANAGER, useValue: cacheManager },
      ],
    }).compile();

    adapter = moduleRef.get(AuthenticationCacheInvalidatorAdapter);
  });

  it('calls cacheManager.del with the canonical jwt-account key for the given accountId', async () => {
    const accountId = 'account-uuid-1234';

    await adapter.invalidate(accountId);

    expect(cacheManager.del).toHaveBeenCalledTimes(1);
    expect(cacheManager.del).toHaveBeenCalledWith(buildJwtAccountCacheKey(accountId));
    // Verify the exact key format so the test fails if buildJwtAccountCacheKey changes.
    expect(cacheManager.del).toHaveBeenCalledWith(`jwt-account:${accountId}`);
  });

  it('is idempotent — del on a missing key does not throw', async () => {
    // cache-manager del returns void; simulate a no-op for missing keys.
    cacheManager.del.mockResolvedValue(undefined);

    await expect(adapter.invalidate('non-existent-account')).resolves.not.toThrow();
  });
});
