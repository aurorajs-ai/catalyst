// Mock bcrypt.compare so tests can use plaintext-vs-plaintext fixtures.
// oAuthAuthenticateApplication now uses bcrypt.compare(presented, stored);
// stubbing it to do a simple equality check preserves match/mismatch semantics.
jest.mock('bcrypt', () => ({
  compare: jest.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import { OAuthSequelizeAccessTokenRepository } from '@app/o-auth/access-token';
import { OAuthFindApplicationService } from '@app/o-auth/application';
import { OAuthSequelizeRefreshTokenRepository } from '@app/o-auth/refresh-token';
import { ACCOUNT_CACHE_INVALIDATOR } from '@aurora/modules/authentication/domain/ports';
import { Test, TestingModule } from '@nestjs/testing';
import { InvalidClientError } from '../../../domain/errors';
import type { OAuthRevokeTokenInput } from '../../../domain/flows.types';
import { OAuthRevokeTokenService } from './o-auth-revoke-token.service';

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
  let findApplication: { main: jest.Mock };
  let refreshTokenRepo: { repository: { findOne: jest.Mock; update: jest.Mock } };
  let accessTokenRepo: { repository: { findOne: jest.Mock; update: jest.Mock } };
  let cacheInvalidator: { invalidate: jest.Mock };

  beforeEach(async () => {
    findApplication = { main: jest.fn().mockResolvedValue(buildApplication()) };
    refreshTokenRepo = {
      repository: {
        findOne: jest.fn().mockResolvedValue({
          id: REFRESH_TOKEN_ID,
          accessTokenId: ACCESS_TOKEN_ID,
          isRevoked: false,
        }),
        update: jest.fn().mockResolvedValue(undefined),
      },
    };
    accessTokenRepo = {
      repository: {
        // The accountId — needed to invalidate the cached JWT account — lives on the
        // paired access token, not on the refresh token.
        findOne: jest.fn().mockResolvedValue({ id: ACCESS_TOKEN_ID, accountId: ACCOUNT_ID }),
        update: jest.fn().mockResolvedValue(undefined),
      },
    };
    cacheInvalidator = { invalidate: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthRevokeTokenService,
        { provide: OAuthFindApplicationService, useValue: findApplication },
        { provide: OAuthSequelizeRefreshTokenRepository, useValue: refreshTokenRepo },
        { provide: OAuthSequelizeAccessTokenRepository, useValue: accessTokenRepo },
        { provide: ACCOUNT_CACHE_INVALIDATOR, useValue: cacheInvalidator },
      ],
    }).compile();

    service = module.get(OAuthRevokeTokenService);
  });

  describe('golden path', () => {
    it('revokes the refresh token and its paired access token, returns revoked=true', async () => {
      const result = await service.main(buildInput());

      expect(refreshTokenRepo.repository.update).toHaveBeenCalledWith(
        { isRevoked: true },
        { where: { id: REFRESH_TOKEN_ID } },
      );
      expect(accessTokenRepo.repository.update).toHaveBeenCalledWith(
        { isRevoked: true },
        { where: { id: ACCESS_TOKEN_ID } },
      );
      expect(result).toEqual({ revoked: true });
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
      refreshTokenRepo.repository.findOne.mockResolvedValue(null);

      await service.main(buildInput());

      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
    });

    it('does NOT invalidate again when the token is already revoked', async () => {
      refreshTokenRepo.repository.findOne.mockResolvedValue({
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
      accessTokenRepo.repository.findOne.mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        accountId: null,
      });

      const result = await service.main(buildInput());

      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
      expect(result).toEqual({ revoked: true });
      // The revocation itself still happens — only the cache eviction is skipped.
      expect(refreshTokenRepo.repository.update).toHaveBeenCalled();
    });

    it('still returns revoked=true when cache invalidation fails (best-effort, never blocks logout)', async () => {
      cacheInvalidator.invalidate.mockRejectedValue(new Error('cache down'));

      const result = await service.main(buildInput());

      expect(result).toEqual({ revoked: true });
      expect(refreshTokenRepo.repository.update).toHaveBeenCalled();
    });
  });

  describe('invalid_client', () => {
    it('throws InvalidClientError when the application is not found, without touching tokens', async () => {
      findApplication.main.mockRejectedValue(new Error('NotFound'));

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.repository.findOne).not.toHaveBeenCalled();
    });

    it('throws InvalidClientError when the application secret mismatches', async () => {
      findApplication.main.mockResolvedValue(buildApplication({ secret: 'wrong' }));

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.repository.findOne).not.toHaveBeenCalled();
    });
  });

  describe('idempotent / non-enumerable', () => {
    it('returns revoked=true and performs no update when the token is unknown', async () => {
      refreshTokenRepo.repository.findOne.mockResolvedValue(null);

      const result = await service.main(buildInput());

      expect(result).toEqual({ revoked: true });
      expect(refreshTokenRepo.repository.update).not.toHaveBeenCalled();
      expect(accessTokenRepo.repository.update).not.toHaveBeenCalled();
    });

    it('returns revoked=true and performs no update when the token is already revoked', async () => {
      refreshTokenRepo.repository.findOne.mockResolvedValue({
        id: REFRESH_TOKEN_ID,
        accessTokenId: ACCESS_TOKEN_ID,
        isRevoked: true,
      });

      const result = await service.main(buildInput());

      expect(result).toEqual({ revoked: true });
      expect(refreshTokenRepo.repository.update).not.toHaveBeenCalled();
      expect(accessTokenRepo.repository.update).not.toHaveBeenCalled();
    });
  });
});
