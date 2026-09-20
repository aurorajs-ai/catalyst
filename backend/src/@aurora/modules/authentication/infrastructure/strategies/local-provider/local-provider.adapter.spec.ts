import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request } from 'express';
import { randomUUID } from 'node:crypto';
import type { Mock } from 'vitest';
import { ACCOUNT_LOADER, type AuthenticatedAccount } from '../../../domain/ports/index.js';
import { buildJwtAccountCacheKey } from '../cache-key.js';
import { LocalProviderAdapter } from './local-provider.adapter.js';

/** Builds a fake AuthenticatedAccount as IAccountLoader.loadById would return it — plain,
 * undecorated, with `impersonatedBy` defaulted to null (never set by the loader itself). */
const buildFakeAccount = (id: string): AuthenticatedAccount => ({
  id,
  clientId: 'client-1',
  email: 'user@example.com',
  username: 'testuser',
  isActive: true,
  scopes: [],
  dApplicationCodes: [],
  dPermissions: { all: [] },
  dTenants: [],
  hasAddChildTenants: false,
  meta: null,
  roles: [],
  tenants: [],
  user: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  impersonatedBy: null,
});

describe('LocalProviderAdapter', () => {
  let adapter: LocalProviderAdapter;
  let cacheManager: { get: Mock; set: Mock };
  let accountLoader: { loadById: Mock };
  const fakeRequest = {} as Request;

  beforeEach(async () => {
    cacheManager = { get: vi.fn().mockResolvedValue(undefined), set: vi.fn() };
    accountLoader = { loadById: vi.fn() };

    const config = {
      // OAUTH_STRATEGY intentionally NOT 'local-provider': skips the constructor's
      // readFileSync(publicKeyPath) — irrelevant to validate(), which never reads
      // this.publicKey. Keeps this suite filesystem-free.
      get: vi.fn((_key: string, fallback?: unknown) => fallback),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocalProviderAdapter,
        { provide: ConfigService, useValue: config },
        { provide: CACHE_MANAGER, useValue: cacheManager },
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
      ],
    }).compile();

    adapter = module.get(LocalProviderAdapter);
  });

  describe('impersonatedBy propagation', () => {
    it('a token without act yields impersonatedBy: null', async () => {
      const accountId = randomUUID();
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      const result = await adapter.validate(fakeRequest, { aci: accountId });

      expect(result.impersonatedBy).toBeNull();
    });

    it('a token with act.aci yields that id as impersonatedBy', async () => {
      const accountId = randomUUID();
      const actorId = randomUUID();
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      const result = await adapter.validate(fakeRequest, {
        aci: accountId,
        act: { aci: actorId },
      });

      expect(result.id).toBe(accountId);
      expect(result.impersonatedBy).toBe(actorId);
    });
  });

  describe('cache purity (D3 — the load-bearing case)', () => {
    it('caches the UNDECORATED account: cacheManager.set never receives impersonatedBy on an impersonation request', async () => {
      const accountId = randomUUID();
      const actorId = randomUUID();
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await adapter.validate(fakeRequest, { aci: accountId, act: { aci: actorId } });

      expect(cacheManager.set).toHaveBeenCalledTimes(1);
      const [cacheKey, cachedValue] = cacheManager.set.mock.calls[0];
      expect(cacheKey).toBe(buildJwtAccountCacheKey(accountId));
      // The value cached must be null — NEVER the actor id — regardless of whether the account
      // shape carries the key (the real loader always sets it to null on a fresh load).
      expect((cachedValue as AuthenticatedAccount).impersonatedBy).toBeNull();
      expect((cachedValue as AuthenticatedAccount).impersonatedBy).not.toBe(actorId);
    });

    it('a subsequent normal-token request for the same account resolves impersonatedBy: null from the cache', async () => {
      const accountId = randomUUID();
      const actorId = randomUUID();
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      // First request: impersonation — populates the cache via the real (mocked) set().
      await adapter.validate(fakeRequest, { aci: accountId, act: { aci: actorId } });
      const [, cachedValue] = cacheManager.set.mock.calls[0];

      // Simulate the cache hit path: what set() stored is what get() would return.
      cacheManager.get.mockResolvedValue(cachedValue);

      // Second request: a NORMAL token (no act) for the same account, hits the cache.
      const result = await adapter.validate(fakeRequest, { aci: accountId });

      expect(accountLoader.loadById).toHaveBeenCalledTimes(1); // no second load — cache hit
      expect(result.impersonatedBy).toBeNull();
    });
  });

  // ─── F5 — structural purity: never alias the cached/loaded object ─────────
  //
  // On a NON-impersonated request the adapter previously returned the cached or freshly-loaded
  // object BY REFERENCE. Any downstream mutation of `req.user` (a common pattern for enrichment
  // middleware) would then corrupt the SAME object instance sitting in the cache — a different
  // vector to the same class of bug D3 already guards against for `impersonatedBy` itself.

  describe('F5 — always returns a copy, never the original object by reference', () => {
    it('the fresh-load path never returns the exact object instance handed to cacheManager.set', async () => {
      const accountId = randomUUID();
      const loaded = buildFakeAccount(accountId);
      accountLoader.loadById.mockResolvedValue(loaded);

      const result = await adapter.validate(fakeRequest, { aci: accountId });

      expect(result).not.toBe(loaded);
      const [, cachedValue] = cacheManager.set.mock.calls[0];
      expect(result).not.toBe(cachedValue);
      // Still equal in content — only the identity changes.
      expect(result).toEqual({ ...loaded, impersonatedBy: null });
    });

    it('the cache-hit path never returns the exact object instance cacheManager.get resolved', async () => {
      const accountId = randomUUID();
      const cached = buildFakeAccount(accountId);
      cacheManager.get.mockResolvedValue(cached);

      const result = await adapter.validate(fakeRequest, { aci: accountId });

      expect(result).not.toBe(cached);
      expect(result).toEqual({ ...cached, impersonatedBy: null });
    });
  });
});
