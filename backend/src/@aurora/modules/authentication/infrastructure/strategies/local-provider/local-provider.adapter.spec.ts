import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import type { Request } from 'express';
import { randomUUID } from 'node:crypto';
import type { Mock } from 'vitest';
import { InvalidTokenError } from '../../../domain/errors/index.js';
import {
  ACCESS_TOKEN_STATE_READER,
  ACCOUNT_LOADER,
  type AccessTokenState,
  type AuthenticatedAccount,
} from '../../../domain/ports/index.js';
import { TOKEN_ISSUER } from '../../../domain/token-format.js';
import { AccessTokenLivenessService } from '../access-token-liveness.service.js';
import {
  AudienceConfinementService,
  INTERNAL_CALL_HEADER,
} from '../audience-confinement.service.js';
import { buildJwtAccountCacheKey } from '../cache-key.js';
import { LocalProviderAdapter } from './local-provider.adapter.js';

/** Builds a fake AuthenticatedAccount as IAccountLoader.loadById would return it — plain,
 * undecorated, with `impersonatedBy` and `audience` defaulted to null (never set by the loader). */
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
  dAncestorTenants: [],
  hasAddChildTenants: false,
  meta: null,
  roles: [],
  tenants: [],
  user: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  impersonatedBy: null,
  audience: null,
});

/** A request whose bearer carries the given JOSE header `typ`. Only the header is read by the
 * adapter (passport already verified the signature), so an HS256 test token is enough. */
const buildRequest = (typ: string = 'at+jwt'): Request => {
  const token = new JwtService().sign({}, { secret: 'test-secret', header: { alg: 'HS256', typ } });
  return { headers: { authorization: `Bearer ${token}` } } as Request;
};

const MCP_URL = 'https://erp.example/mcp';

/** A request with the pathname and headers the audience rule reads. */
const buildRoutedRequest = (path: string, headers: Record<string, string> = {}): Request =>
  ({
    ...buildRequest(),
    originalUrl: path,
    headers: { ...buildRequest().headers, ...headers },
  }) as Request;

const FUTURE = (): string => new Date(Date.now() + 60_000).toISOString();
const PAST = (): string => new Date(Date.now() - 60_000).toISOString();

const buildPayload = (
  accountId: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> => ({
  sub: accountId,
  jti: randomUUID(),
  client_id: 'HUB',
  aud: 'HUB',
  ...extra,
});

describe('LocalProviderAdapter', () => {
  let adapter: LocalProviderAdapter;
  let confinement: AudienceConfinementService;
  let cacheManager: { get: Mock; set: Mock };
  let accountLoader: { loadById: Mock };
  let stateReader: { findById: Mock };
  const fakeRequest = buildRequest();

  /** Makes the state reader answer with a live row bound to `accountId`. */
  const stubLiveRow = (accountId: string, overrides: Partial<AccessTokenState> = {}): void => {
    stateReader.findById.mockResolvedValue({
      accountId,
      isRevoked: false,
      expiresAt: FUTURE(),
      ...overrides,
    } satisfies AccessTokenState);
  };

  beforeEach(async () => {
    cacheManager = { get: vi.fn().mockResolvedValue(undefined), set: vi.fn() };
    accountLoader = { loadById: vi.fn() };
    stateReader = { findById: vi.fn() };

    const config = {
      // OAUTH_STRATEGY intentionally NOT 'local-provider': skips the constructor's
      // readFileSync(publicKeyPath) — irrelevant to validate(), which never reads
      // this.publicKey. Keeps this suite filesystem-free.
      get: vi.fn((key: string, fallback?: unknown) =>
        key === 'MCP_RESOURCE_URL' ? MCP_URL : fallback,
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LocalProviderAdapter,
        AccessTokenLivenessService,
        AudienceConfinementService,
        { provide: ConfigService, useValue: config },
        { provide: CACHE_MANAGER, useValue: cacheManager },
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: ACCESS_TOKEN_STATE_READER, useValue: stateReader },
      ],
    }).compile();

    adapter = module.get(LocalProviderAdapter);
    confinement = module.get(AudienceConfinementService);
  });

  describe('passport options', () => {
    it('verifies tokens against the issuer the signer stamps (a past mismatch rejected every token)', () => {
      expect(adapter.getPassportOptions().issuer).toBe(TOKEN_ISSUER);
    });
  });

  describe('impersonatedBy propagation', () => {
    it('a token without act yields impersonatedBy: null', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      const result = await adapter.validate(fakeRequest, buildPayload(accountId));

      expect(result.impersonatedBy).toBeNull();
    });

    it('a token with act.sub yields that id as impersonatedBy', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      const actorId = randomUUID();
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      const result = await adapter.validate(
        fakeRequest,
        buildPayload(accountId, { act: { sub: actorId } }),
      );

      expect(result.id).toBe(accountId);
      expect(result.impersonatedBy).toBe(actorId);
    });
  });

  describe('cache purity (D3 — the load-bearing case)', () => {
    it('caches the UNDECORATED account: cacheManager.set never receives impersonatedBy on an impersonation request', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      const actorId = randomUUID();
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await adapter.validate(fakeRequest, buildPayload(accountId, { act: { sub: actorId } }));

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
      stubLiveRow(accountId);
      const actorId = randomUUID();
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      // First request: impersonation — populates the cache via the real (mocked) set().
      await adapter.validate(fakeRequest, buildPayload(accountId, { act: { sub: actorId } }));
      const [, cachedValue] = cacheManager.set.mock.calls[0];

      // Simulate the cache hit path: what set() stored is what get() would return.
      cacheManager.get.mockResolvedValue(cachedValue);

      // Second request: a NORMAL token (no act) for the same account, hits the cache.
      const result = await adapter.validate(fakeRequest, buildPayload(accountId));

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
      stubLiveRow(accountId);
      const loaded = buildFakeAccount(accountId);
      accountLoader.loadById.mockResolvedValue(loaded);

      const result = await adapter.validate(fakeRequest, buildPayload(accountId));

      expect(result).not.toBe(loaded);
      const [, cachedValue] = cacheManager.set.mock.calls[0];
      expect(result).not.toBe(cachedValue);
      // Still equal in content — only the identity changes.
      expect(result).toEqual({ ...loaded, impersonatedBy: null, audience: 'HUB' });
    });

    it('the cache-hit path never returns the exact object instance cacheManager.get resolved', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      const cached = buildFakeAccount(accountId);
      cacheManager.get.mockResolvedValue(cached);

      const result = await adapter.validate(fakeRequest, buildPayload(accountId));

      expect(result).not.toBe(cached);
      expect(result).toEqual({ ...cached, impersonatedBy: null, audience: 'HUB' });
    });
  });

  describe('token kind and claims', () => {
    it.each(['JWT', 'hub-session+jwt'])('rejects a token whose header typ is %s', async (typ) => {
      const accountId = randomUUID();
      stubLiveRow(accountId);

      await expect(adapter.validate(buildRequest(typ), buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
      expect(stateReader.findById).not.toHaveBeenCalled();
    });

    it('rejects a request without a bearer token', async () => {
      await expect(
        adapter.validate({ headers: {} } as Request, buildPayload(randomUUID())),
      ).rejects.toThrow(InvalidTokenError);
    });

    it('rejects a payload without sub', async () => {
      await expect(
        adapter.validate(fakeRequest, { jti: randomUUID(), client_id: 'HUB', aud: 'HUB' }),
      ).rejects.toThrow(InvalidTokenError);
      expect(stateReader.findById).not.toHaveBeenCalled();
    });

    it('rejects a payload without jti', async () => {
      await expect(
        adapter.validate(fakeRequest, { sub: randomUUID(), client_id: 'HUB', aud: 'HUB' }),
      ).rejects.toThrow(InvalidTokenError);
      expect(stateReader.findById).not.toHaveBeenCalled();
    });
  });

  describe('per-request access-token row check (D1)', () => {
    it('reads the row by the jti, exactly once per validation', async () => {
      const accountId = randomUUID();
      const payload = buildPayload(accountId);
      stubLiveRow(accountId);
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await adapter.validate(fakeRequest, payload);

      expect(stateReader.findById).toHaveBeenCalledTimes(1);
      expect(stateReader.findById).toHaveBeenCalledWith(payload.jti);
    });

    it('rejects when the row is missing', async () => {
      const accountId = randomUUID();
      stateReader.findById.mockResolvedValue(null);
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
    });

    it('rejects when the row is revoked', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId, { isRevoked: true });
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
    });

    it('rejects when the row is past its expiresAt', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId, { expiresAt: PAST() });
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
    });

    it('rejects when the row carries no expiry (cannot prove it is live)', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId, { expiresAt: null });
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
    });

    it('rejects when the row belongs to another account than sub', async () => {
      const accountId = randomUUID();
      stubLiveRow(randomUUID());
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
    });

    it('reads the row on every call even when the account is cached', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      cacheManager.get.mockResolvedValue(buildFakeAccount(accountId));

      await adapter.validate(fakeRequest, buildPayload(accountId));
      await adapter.validate(fakeRequest, buildPayload(accountId));

      expect(stateReader.findById).toHaveBeenCalledTimes(2);
      expect(accountLoader.loadById).not.toHaveBeenCalled();
    });

    it('rejects a revoked row even when the account is cached', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId, { isRevoked: true });
      cacheManager.get.mockResolvedValue(buildFakeAccount(accountId));

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
    });
  });

  describe('inactive account', () => {
    it('rejects a cached inactive account', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      cacheManager.get.mockResolvedValue({ ...buildFakeAccount(accountId), isActive: false });

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
    });

    it('rejects a loaded inactive account and does not cache it', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      accountLoader.loadById.mockResolvedValue({ ...buildFakeAccount(accountId), isActive: false });

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
      expect(cacheManager.set).not.toHaveBeenCalled();
    });

    it('rejects when the account no longer exists', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      accountLoader.loadById.mockResolvedValue(null);

      await expect(adapter.validate(fakeRequest, buildPayload(accountId))).rejects.toThrow(
        InvalidTokenError,
      );
    });
  });

  describe('audience propagation', () => {
    it('exposes the aud claim as a per-request audience and never caches it', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      const result = await adapter.validate(
        fakeRequest,
        buildPayload(accountId, { aud: 'SATELLITE' }),
      );

      expect(result.audience).toBe('SATELLITE');
      const [, cachedValue] = cacheManager.set.mock.calls[0];
      expect((cachedValue as AuthenticatedAccount).audience).toBeNull();
    });

    it('a later request on the cached account takes its own audience, not the first one', async () => {
      const accountId = randomUUID();
      stubLiveRow(accountId);
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));

      await adapter.validate(fakeRequest, buildPayload(accountId, { aud: 'FIRST' }));
      cacheManager.get.mockResolvedValue(cacheManager.set.mock.calls[0][1]);
      const second = await adapter.validate(
        fakeRequest,
        buildPayload(accountId, { aud: 'SECOND' }),
      );

      expect(second.audience).toBe('SECOND');
    });
  });
  describe('MCP audience confinement', () => {
    const mcpPayload = (accountId: string) => buildPayload(accountId, { aud: MCP_URL });
    const stubAccount = (accountId: string): void => {
      stubLiveRow(accountId);
      accountLoader.loadById.mockResolvedValue(buildFakeAccount(accountId));
    };

    it('refuses an MCP-audience token on a route that is not the MCP endpoint', async () => {
      const accountId = randomUUID();
      stubAccount(accountId);

      await expect(
        adapter.validate(buildRoutedRequest('/api/iam/accounts'), mcpPayload(accountId)),
      ).rejects.toThrow(InvalidTokenError);
    });

    it('refuses an MCP-audience token on /graphql without the secret', async () => {
      const accountId = randomUUID();
      stubAccount(accountId);

      await expect(
        adapter.validate(buildRoutedRequest('/graphql'), mcpPayload(accountId)),
      ).rejects.toThrow(InvalidTokenError);
    });

    it('refuses an MCP-audience token on /graphql with a wrong secret', async () => {
      const accountId = randomUUID();
      stubAccount(accountId);

      await expect(
        adapter.validate(
          buildRoutedRequest('/graphql', { [INTERNAL_CALL_HEADER]: 'wrong' }),
          mcpPayload(accountId),
        ),
      ).rejects.toThrow(InvalidTokenError);
    });

    it('accepts an MCP-audience token on /graphql with the process secret', async () => {
      const accountId = randomUUID();
      stubAccount(accountId);
      const { name, value } = confinement.internalCallHeader;

      const result = await adapter.validate(
        buildRoutedRequest('/graphql', { [name]: value }),
        mcpPayload(accountId),
      );

      expect(result.audience).toBe(MCP_URL);
    });

    it('reads the route from the original URL, ignoring the query string and any mount-relative path', async () => {
      const accountId = randomUUID();
      stubAccount(accountId);
      const { name, value } = confinement.internalCallHeader;
      const request = buildRoutedRequest('/graphql?operationName=x', { [name]: value });
      Object.assign(request, { path: '/' });

      await expect(adapter.validate(request, mcpPayload(accountId))).resolves.toMatchObject({
        audience: MCP_URL,
      });
    });

    it('accepts an MCP-audience token at the MCP endpoint', async () => {
      const accountId = randomUUID();
      stubAccount(accountId);

      const result = await adapter.validate(buildRoutedRequest('/mcp'), mcpPayload(accountId));

      expect(result.audience).toBe(MCP_URL);
    });

    it('does not touch a token of another audience, with or without the secret', async () => {
      const accountId = randomUUID();
      stubAccount(accountId);

      await expect(
        adapter.validate(buildRoutedRequest('/graphql'), buildPayload(accountId)),
      ).resolves.toMatchObject({ audience: 'HUB' });
    });
  });
});
