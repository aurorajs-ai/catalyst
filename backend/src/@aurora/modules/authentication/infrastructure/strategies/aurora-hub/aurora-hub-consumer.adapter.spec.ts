import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import axios from 'axios';
import type { Request } from 'express';
import { randomUUID } from 'node:crypto';
import type { Mock } from 'vitest';
import { InvalidTokenError } from '../../../domain/errors/index.js';
import type { AuthenticatedAccount } from '../../../domain/ports/index.js';
import { keepSessionAccessToken } from '../access-token-extractor.js';
import { buildJwtAccountCacheKey } from '../cache-key.js';
import { AuroraHubConsumerAdapter } from './aurora-hub-consumer.adapter.js';

vi.mock('axios', () => ({ default: { post: vi.fn() } }));

const APPLICATION_CODE = 'SATELLITE';
const HUB_URL = 'http://hub.test';
const CACHE_TTL_MS = 300_000;

const buildRequest = (typ: string = 'at+jwt'): Request => {
  const token = new JwtService().sign({}, { secret: 'test-secret', header: { alg: 'HS256', typ } });
  return { headers: { authorization: `Bearer ${token}` } } as Request;
};

const buildPayload = (
  accountId: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> => ({
  sub: accountId,
  jti: randomUUID(),
  client_id: APPLICATION_CODE,
  aud: APPLICATION_CODE,
  ...extra,
});

const hubAccount = (id: string): Record<string, unknown> => ({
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
});

describe('AuroraHubConsumerAdapter', () => {
  let adapter: AuroraHubConsumerAdapter;
  let post: Mock;
  let store: Map<string, unknown>;
  let cacheManager: { get: Mock; set: Mock };

  const buildAdapter = async (
    applicationCode: string | null = APPLICATION_CODE,
  ): Promise<AuroraHubConsumerAdapter> => {
    const config = {
      get: vi.fn((key: string, fallback?: unknown) => {
        if (key === 'OAUTH_HUB_SERVER_URL') return HUB_URL;
        if (key === 'OAUTH_APPLICATION_CODE') return applicationCode ?? undefined;
        return fallback;
      }),
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuroraHubConsumerAdapter,
        { provide: ConfigService, useValue: config },
        { provide: CACHE_MANAGER, useValue: cacheManager },
      ],
    }).compile();
    return module.get(AuroraHubConsumerAdapter);
  };

  beforeEach(async () => {
    store = new Map();
    cacheManager = {
      get: vi.fn((key: string) => Promise.resolve(store.get(key))),
      set: vi.fn((key: string, value: unknown) => {
        store.set(key, value);
        return Promise.resolve();
      }),
    };
    post = vi.mocked(axios.post) as Mock;
    post.mockReset();
    adapter = await buildAdapter();
  });

  describe('passport options', () => {
    it('verifies RS256 with the shared issuer and the satellite application code as audience', () => {
      const options = adapter.getPassportOptions();

      expect(options.algorithms).toEqual(['RS256']);
      expect(options.issuer).toBe('Aurora Catalyst');
      expect(options.audience).toBe(APPLICATION_CODE);
      expect((options as { secretOrKeyProvider?: unknown }).secretOrKeyProvider).toBeTypeOf(
        'function',
      );
    });

    it('refuses to start without OAUTH_APPLICATION_CODE instead of skipping the audience check', async () => {
      const unconfigured = await buildAdapter(null);

      expect(() => unconfigured.getPassportOptions()).toThrow(/OAUTH_APPLICATION_CODE/);
    });
  });

  describe('validate', () => {
    it('rejects a token whose header typ is not at+jwt without calling the hub', async () => {
      await expect(
        adapter.validate(buildRequest('hub-session+jwt'), buildPayload(randomUUID())),
      ).rejects.toThrow(InvalidTokenError);
      expect(post).not.toHaveBeenCalled();
    });

    it('rejects a payload without sub', async () => {
      await expect(
        adapter.validate(buildRequest(), { jti: randomUUID(), aud: APPLICATION_CODE }),
      ).rejects.toThrow(InvalidTokenError);
      expect(post).not.toHaveBeenCalled();
    });

    it('rejects a payload without jti', async () => {
      await expect(
        adapter.validate(buildRequest(), { sub: randomUUID(), aud: APPLICATION_CODE }),
      ).rejects.toThrow(InvalidTokenError);
      expect(post).not.toHaveBeenCalled();
    });

    it('resolves the account from the hub, reading sub, and forwards the bearer', async () => {
      const accountId = randomUUID();
      post.mockResolvedValue({ data: { data: { iamMeAccount: hubAccount(accountId) } } });
      const req = buildRequest();

      const result = await adapter.validate(req, buildPayload(accountId));

      expect(result.id).toBe(accountId);
      expect(result.impersonatedBy).toBeNull();
      expect(post).toHaveBeenCalledTimes(1);
      const [url, , config] = post.mock.calls[0];
      expect(url).toBe(`${HUB_URL}/graphql`);
      expect(config.headers.Authorization).toBe(req.headers.authorization);
    });

    it('forwards the token of a cookie session as Bearer, and not the cookie', async () => {
      const accountId = randomUUID();
      post.mockResolvedValue({ data: { data: { iamMeAccount: hubAccount(accountId) } } });
      const token = buildRequest().headers.authorization!.split(' ')[1];
      const req = { headers: { cookie: 'aurora-session-aurora=opaque' } } as Request;
      keepSessionAccessToken(req, token);

      await adapter.validate(req, buildPayload(accountId));

      const [, , config] = post.mock.calls[0];
      expect(config.headers).toEqual({
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      });
      expect(req.headers.authorization).toBeUndefined();
    });

    it('requests dAncestorTenants in the iamMeAccount selection and carries the hub value on the principal', async () => {
      const accountId = randomUUID();
      const ancestors = [randomUUID(), randomUUID()];
      post.mockResolvedValue({
        data: {
          data: { iamMeAccount: { ...hubAccount(accountId), dAncestorTenants: ancestors } },
        },
      });

      const result = await adapter.validate(buildRequest(), buildPayload(accountId));

      const [, body] = post.mock.calls[0];
      expect(body.query).toMatch(/\bdAncestorTenants\b/);
      expect(result.dAncestorTenants).toEqual(ancestors);
    });

    it('rejects with the hub message when the hub answers with GraphQL errors', async () => {
      post.mockResolvedValue({ data: { errors: [{ message: 'invalid_token' }] } });

      await expect(
        adapter.validate(buildRequest(), buildPayload(randomUUID())),
      ).rejects.toMatchObject({ name: 'InvalidTokenError', description: 'invalid_token' });
    });
  });

  describe('account cache keyed by jti (D12)', () => {
    it('caches under a key derived from the jti, for 5 minutes', async () => {
      const accountId = randomUUID();
      const payload = buildPayload(accountId);
      post.mockResolvedValue({ data: { data: { iamMeAccount: hubAccount(accountId) } } });

      await adapter.validate(buildRequest(), payload);

      expect(cacheManager.set).toHaveBeenCalledTimes(1);
      const [key, , ttl] = cacheManager.set.mock.calls[0];
      expect(key).toContain(payload.jti as string);
      expect(key).not.toBe(buildJwtAccountCacheKey(accountId));
      expect(ttl).toBe(CACHE_TTL_MS);
    });

    it('serves the same token from the cache without a second hub call', async () => {
      const accountId = randomUUID();
      const payload = buildPayload(accountId);
      post.mockResolvedValue({ data: { data: { iamMeAccount: hubAccount(accountId) } } });

      const first = await adapter.validate(buildRequest(), payload);
      const second = await adapter.validate(buildRequest(), payload);

      expect(post).toHaveBeenCalledTimes(1);
      expect(second.id).toBe(first.id);
    });

    it('gives two tokens of the same account two entries, each with its own hub call', async () => {
      const accountId = randomUUID();
      post.mockResolvedValue({ data: { data: { iamMeAccount: hubAccount(accountId) } } });

      await adapter.validate(buildRequest(), buildPayload(accountId));
      await adapter.validate(buildRequest(), buildPayload(accountId));

      expect(post).toHaveBeenCalledTimes(2);
      const keys = cacheManager.set.mock.calls.map(([key]) => key as string);
      expect(new Set(keys).size).toBe(2);
    });

    it('does not let a sibling token keep a revoked token alive: an expired entry re-queries the hub and is rejected', async () => {
      const accountId = randomUUID();
      const revoked = buildPayload(accountId);
      const sibling = buildPayload(accountId);
      post.mockResolvedValue({ data: { data: { iamMeAccount: hubAccount(accountId) } } });

      await adapter.validate(buildRequest(), revoked);
      await adapter.validate(buildRequest(), sibling);

      // The revoked token's entry expires (cache TTL); the sibling's stays. The hub now refuses it.
      store.delete(
        cacheManager.set.mock.calls.find(([key]) =>
          (key as string).includes(revoked.jti as string),
        )![0],
      );
      post.mockResolvedValue({ data: { errors: [{ message: 'invalid_token' }] } });

      await expect(adapter.validate(buildRequest(), revoked)).rejects.toThrow(InvalidTokenError);
      expect(post).toHaveBeenCalledTimes(3);
      // The sibling is unaffected: its own entry still serves it.
      const stillValid: AuthenticatedAccount = await adapter.validate(buildRequest(), sibling);
      expect(stillValid.id).toBe(accountId);
      expect(post).toHaveBeenCalledTimes(3);
    });
  });
});
