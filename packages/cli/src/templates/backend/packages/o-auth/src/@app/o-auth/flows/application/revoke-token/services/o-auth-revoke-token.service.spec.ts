// Mock bcrypt.compare so tests can use plaintext-vs-plaintext fixtures.
// oAuthAuthenticateApplication now uses bcrypt.compare(presented, stored);
// stubbing it to do a simple equality check preserves match/mismatch semantics.
vi.mock('bcrypt', () => ({
  compare: vi.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/index.js';
import type { Mock } from 'vitest';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { ACCOUNT_CACHE_INVALIDATOR } from '@aurora/modules/authentication/domain/ports/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import { InvalidClientError } from '../../../domain/errors/index.js';
import type { OAuthRevokeTokenInput } from '../../../domain/flows.types.js';
import { OAuthRevokeTokenService } from './o-auth-revoke-token.service.js';

const APPLICATION_CODE = 'aurora';
const APPLICATION_SECRET = 'top-secret-12345';
const ACCESS_TOKEN_ID = 'tok-1111-1111-1111-111111111111';
const REFRESH_TOKEN_ID = 'ref-1111-1111-1111-111111111111';
const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';

const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  clients: [{ id: 'cli-1111', grantType: 'PASSWORD' }],
  ...overrides,
});

const buildInput = (overrides: Partial<OAuthRevokeTokenInput> = {}): OAuthRevokeTokenInput => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET,
  token: 'opaque-refresh-token-value',
  ...overrides,
});

describe('OAuthRevokeTokenService', () => {
  let service: OAuthRevokeTokenService;
  let findApplication: { main: Mock };
  let refreshTokenRepo: { find: Mock; updateById: Mock };
  let accessTokenRepo: { find: Mock; updateById: Mock };
  let cacheInvalidator: { invalidate: Mock };

  beforeEach(async () => {
    findApplication = { main: vi.fn().mockResolvedValue(buildApplication()) };
    refreshTokenRepo = {
      find: vi.fn().mockResolvedValue({
        id: REFRESH_TOKEN_ID,
        accessTokenId: ACCESS_TOKEN_ID,
        isRevoked: false,
      }),
      updateById: vi.fn().mockResolvedValue(undefined),
    };
    accessTokenRepo = {
      // The accountId — needed to invalidate the cached JWT account — lives on the
      // paired access token, not on the refresh token.
      find: vi.fn().mockResolvedValue({ id: ACCESS_TOKEN_ID, accountId: ACCOUNT_ID }),
      updateById: vi.fn().mockResolvedValue(undefined),
    };
    cacheInvalidator = { invalidate: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthRevokeTokenService,
        { provide: OAuthFindApplicationService, useValue: findApplication },
        { provide: OAuthDrizzleRefreshTokenRepository, useValue: refreshTokenRepo },
        { provide: OAuthDrizzleAccessTokenRepository, useValue: accessTokenRepo },
        { provide: ACCOUNT_CACHE_INVALIDATOR, useValue: cacheInvalidator },
      ],
    }).compile();

    service = module.get(OAuthRevokeTokenService);
  });

  describe('golden path', () => {
    it('revokes the refresh token and its paired access token, returns revoked=true', async () => {
      const result = await service.main(buildInput());

      // Drizzle port: revocation via repository.updateById (parameterized by id).
      expect(refreshTokenRepo.updateById).toHaveBeenCalledWith({
        id: REFRESH_TOKEN_ID,
        isRevoked: true,
      });
      expect(accessTokenRepo.updateById).toHaveBeenCalledWith({
        id: ACCESS_TOKEN_ID,
        isRevoked: true,
      });
      expect(result).toEqual({ revoked: true });
    });

    it('looks up the refresh token via the Aurora Query DSL (where.token.eq), not just any argument', async () => {
      const input = buildInput({ token: 'the-exact-presented-refresh-token' });

      await service.main(input);

      const [findArgs] = refreshTokenRepo.find.mock.calls[0];
      expect(findArgs.queryStatement.where).toEqual({
        token: { eq: 'the-exact-presented-refresh-token' },
      });
    });

    it('passes a masked-property-query-guard exemption naming "token" with a written reason', async () => {
      await service.main(buildInput());

      const [findArgs] = refreshTokenRepo.find.mock.calls[0];
      expect(findArgs.exemption).toBeDefined();
      expect(findArgs.exemption.aggregate).toBe('OAuthRefreshToken');
      expect(findArgs.exemption.properties).toEqual(['token']);
      expect(typeof findArgs.exemption.reason).toBe('string');
      expect(findArgs.exemption.reason.length).toBeGreaterThan(0);
    });
  });

  describe('cached account invalidation (security: revoked permissions stop being effective)', () => {
    it('invalidates the cached JWT account for the token owner on successful revocation', async () => {
      await service.main(buildInput());

      // accountId comes from the paired access token, not the refresh token.
      expect(cacheInvalidator.invalidate).toHaveBeenCalledWith(ACCOUNT_ID);
      expect(cacheInvalidator.invalidate).toHaveBeenCalledTimes(1);
    });

    it('does NOT invalidate any cache when the token is unknown (no owner to evict)', async () => {
      refreshTokenRepo.find.mockResolvedValue(null);

      await service.main(buildInput());

      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
    });

    it('does NOT invalidate again when the token is already revoked', async () => {
      refreshTokenRepo.find.mockResolvedValue({
        id: REFRESH_TOKEN_ID,
        accessTokenId: ACCESS_TOKEN_ID,
        isRevoked: true,
      });

      await service.main(buildInput());

      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
    });

    it('does NOT invalidate when the paired access token has no accountId (guard against invalidate(null))', async () => {
      // accountId is nullable on the access token; a missing/null owner must skip eviction
      // rather than calling invalidate with a null key.
      accessTokenRepo.find.mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        accountId: null,
      });

      const result = await service.main(buildInput());

      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
      expect(result).toEqual({ revoked: true });
      // The revocation itself still happens — only the cache eviction is skipped.
      expect(refreshTokenRepo.updateById).toHaveBeenCalled();
    });

    it('still returns revoked=true when cache invalidation fails (best-effort, never blocks logout)', async () => {
      cacheInvalidator.invalidate.mockRejectedValue(new Error('cache down'));

      const result = await service.main(buildInput());

      expect(result).toEqual({ revoked: true });
      expect(refreshTokenRepo.updateById).toHaveBeenCalled();
    });
  });

  describe('invalid_client', () => {
    it('throws InvalidClientError when the application is not found, without touching tokens', async () => {
      findApplication.main.mockRejectedValue(new Error('NotFound'));

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.find).not.toHaveBeenCalled();
    });

    it('throws InvalidClientError when the application secret mismatches', async () => {
      findApplication.main.mockResolvedValue(buildApplication({ secret: 'wrong' }));

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.find).not.toHaveBeenCalled();
    });
  });

  describe('idempotent / non-enumerable', () => {
    it('returns revoked=true and performs no update when the token is unknown', async () => {
      refreshTokenRepo.find.mockResolvedValue(null);

      const result = await service.main(buildInput());

      expect(result).toEqual({ revoked: true });
      expect(refreshTokenRepo.updateById).not.toHaveBeenCalled();
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
    });

    it('returns revoked=true and performs no update when the token is already revoked', async () => {
      refreshTokenRepo.find.mockResolvedValue({
        id: REFRESH_TOKEN_ID,
        accessTokenId: ACCESS_TOKEN_ID,
        isRevoked: true,
      });

      const result = await service.main(buildInput());

      expect(result).toEqual({ revoked: true });
      expect(refreshTokenRepo.updateById).not.toHaveBeenCalled();
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
    });
  });
});
