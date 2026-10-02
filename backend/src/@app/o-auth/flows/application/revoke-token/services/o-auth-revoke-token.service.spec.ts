// Mock bcrypt.compare so tests can use plaintext-vs-plaintext fixtures.
// oAuthAuthenticateApplication now uses bcrypt.compare(presented, stored);
// stubbing it to do a simple equality check preserves match/mismatch semantics.
vi.mock('bcrypt', () => ({
  compare: vi.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import { OAuthApplicationTokenEndpointAuthMethodEnum } from '@api/graphql.js';
import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/index.js';
import { oAuthHashRefreshToken } from '@app/o-auth/shared/index.js';
import type { Mock } from 'vitest';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_CACHE_INVALIDATOR,
  HUB_SESSION_MANAGER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import { InvalidClientError } from '../../../domain/errors/index.js';
import type { OAuthRevokeTokenInput } from '../../../domain/flows.types.js';
import { OAuthRevokeTokenService } from './o-auth-revoke-token.service.js';

const APPLICATION_CODE = 'aurora';
const APPLICATION_SECRET = 'top-secret-12345';
const ACCESS_TOKEN_ID = 'tok-1111-1111-1111-111111111111';
const REFRESH_TOKEN_ID = 'ref-1111-1111-1111-111111111111';
const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const ISSUING_CLIENT_ID = 'cli-1111';

const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
  clients: [{ id: ISSUING_CLIENT_ID, grantType: 'AUTHORIZATION_CODE' }],
  ...overrides,
});

const buildInput = (overrides: Partial<OAuthRevokeTokenInput> = {}): OAuthRevokeTokenInput => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET as string | null,
  clientAuthMethod: 'basic',
  token: 'opaque-refresh-token-value',
  ...overrides,
});

describe('OAuthRevokeTokenService', () => {
  let service: OAuthRevokeTokenService;
  let findApplication: { main: Mock };
  let refreshTokenRepo: { find: Mock; updateById: Mock };
  let accessTokenRepo: { findById: Mock; updateById: Mock; revokeByIds: Mock };
  let cacheInvalidator: { invalidate: Mock };
  let hubSessionManager: { verifyAccessToken: Mock };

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
      // The accountId — needed to invalidate the cached JWT account — and the issuing client live
      // on the paired access token, not on the refresh token.
      findById: vi.fn().mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        accountId: ACCOUNT_ID,
        clientId: ISSUING_CLIENT_ID,
      }),
      updateById: vi.fn().mockResolvedValue(undefined),
      revokeByIds: vi.fn().mockResolvedValue(undefined),
    };
    cacheInvalidator = { invalidate: vi.fn().mockResolvedValue(undefined) };
    // Refresh tokens are opaque, so by default the presented value does not verify as an access JWT.
    hubSessionManager = { verifyAccessToken: vi.fn().mockReturnValue(null) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthRevokeTokenService,
        { provide: OAuthFindApplicationService, useValue: findApplication },
        { provide: OAuthDrizzleRefreshTokenRepository, useValue: refreshTokenRepo },
        { provide: OAuthDrizzleAccessTokenRepository, useValue: accessTokenRepo },
        { provide: ACCOUNT_CACHE_INVALIDATOR, useValue: cacheInvalidator },
        { provide: HUB_SESSION_MANAGER, useValue: hubSessionManager },
      ],
    }).compile();

    service = module.get(OAuthRevokeTokenService);
  });

  describe('public client (tokenEndpointAuthMethod NONE)', () => {
    const publicApplication = () =>
      buildApplication({
        secret: null,
        tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.NONE,
      });

    it('revokes its own refresh token with the client_id alone and no secret', async () => {
      findApplication.main.mockResolvedValue(publicApplication());

      const result = await service.main(
        buildInput({ clientSecret: null, clientAuthMethod: 'none' }),
      );

      expect(refreshTokenRepo.updateById).toHaveBeenCalledWith({
        id: REFRESH_TOKEN_ID,
        isRevoked: true,
      });
      expect(result).toEqual({ revoked: true });
    });

    it('rejects a public client that presents Basic credentials and revokes nothing', async () => {
      findApplication.main.mockResolvedValue(publicApplication());

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.updateById).not.toHaveBeenCalled();
    });
  });

  describe('golden path', () => {
    it('revokes the refresh token and its paired access token, returns revoked=true', async () => {
      const result = await service.main(buildInput());

      // Drizzle port: revocation via repository.updateById (parameterized by id).
      expect(refreshTokenRepo.updateById).toHaveBeenCalledWith({
        id: REFRESH_TOKEN_ID,
        isRevoked: true,
      });
      expect(accessTokenRepo.revokeByIds).toHaveBeenCalledWith([ACCESS_TOKEN_ID]);
      expect(result).toEqual({ revoked: true });
    });

    it('looks up the refresh token by the SHA-256 digest of the presented value, with no masked-property exemption', async () => {
      const input = buildInput({ token: 'the-exact-presented-refresh-token' });

      await service.main(input);

      const [findArgs] = refreshTokenRepo.find.mock.calls[0];
      expect(findArgs.queryStatement.where).toEqual({
        tokenHash: { eq: oAuthHashRefreshToken('the-exact-presented-refresh-token') },
      });
      expect(findArgs.exemption).toBeUndefined();
      expect(JSON.stringify(findArgs)).not.toContain('the-exact-presented-refresh-token');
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
      accessTokenRepo.findById.mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        accountId: null,
        clientId: ISSUING_CLIENT_ID,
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

  describe('access token revocation (RFC 7009 §2.1: the endpoint accepts access tokens too)', () => {
    const ACCESS_JTI = 'jti-1111-1111-1111-111111111111';

    beforeEach(() => {
      hubSessionManager.verifyAccessToken.mockReturnValue({
        jti: ACCESS_JTI,
        accountId: ACCOUNT_ID,
        clientId: APPLICATION_CODE,
        actorId: 'operator-1',
      });
      accessTokenRepo.findById = vi
        .fn()
        .mockResolvedValue({ id: ACCESS_JTI, accountId: ACCOUNT_ID, isRevoked: false });
    });

    it('revokes the access row by jti and evicts the account cache when the value verifies as an access JWT', async () => {
      const result = await service.main(
        buildInput({ token: 'a.b.c', tokenTypeHint: 'access_token' }),
      );

      expect(hubSessionManager.verifyAccessToken).toHaveBeenCalledWith('a.b.c');
      expect(accessTokenRepo.updateById).toHaveBeenCalledWith({ id: ACCESS_JTI, isRevoked: true });
      expect(cacheInvalidator.invalidate).toHaveBeenCalledWith(ACCOUNT_ID);
      expect(refreshTokenRepo.find).not.toHaveBeenCalled();
      expect(result).toEqual({ revoked: true });
    });

    it('detects an access JWT even without a token_type_hint', async () => {
      await service.main(buildInput({ token: 'a.b.c' }));

      expect(accessTokenRepo.updateById).toHaveBeenCalledWith({ id: ACCESS_JTI, isRevoked: true });
    });

    it('is a successful no-op when the access row is unknown', async () => {
      accessTokenRepo.findById = vi.fn().mockResolvedValue(null);

      const result = await service.main(buildInput({ token: 'a.b.c' }));

      expect(result).toEqual({ revoked: true });
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
    });

    it('is a successful no-op when the access row is already revoked', async () => {
      accessTokenRepo.findById = vi
        .fn()
        .mockResolvedValue({ id: ACCESS_JTI, accountId: ACCOUNT_ID, isRevoked: true });

      const result = await service.main(buildInput({ token: 'a.b.c' }));

      expect(result).toEqual({ revoked: true });
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
    });

    it('is a successful no-op for an invalid access JWT hinted as access_token', async () => {
      hubSessionManager.verifyAccessToken.mockReturnValue(null);
      refreshTokenRepo.find.mockResolvedValue(null);

      const result = await service.main(
        buildInput({ token: 'forged.jwt.value', tokenTypeHint: 'access_token' }),
      );

      expect(result).toEqual({ revoked: true });
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
    });

    it('still revokes the row when cache eviction fails (best-effort)', async () => {
      cacheInvalidator.invalidate.mockRejectedValue(new Error('cache down'));

      const result = await service.main(buildInput({ token: 'a.b.c' }));

      expect(result).toEqual({ revoked: true });
      expect(accessTokenRepo.updateById).toHaveBeenCalledWith({ id: ACCESS_JTI, isRevoked: true });
    });
  });

  describe('client binding (RFC 7009 §2.1: only the client the token was issued to may revoke it)', () => {
    it('access token of ANOTHER client: silent success, nothing revoked, no cache eviction', async () => {
      hubSessionManager.verifyAccessToken.mockReturnValue({
        jti: 'jti-other',
        accountId: ACCOUNT_ID,
        clientId: 'another-application',
        actorId: null,
      });
      accessTokenRepo.findById = vi
        .fn()
        .mockResolvedValue({ id: 'jti-other', accountId: ACCOUNT_ID, isRevoked: false });

      const result = await service.main(buildInput({ token: 'a.b.c' }));

      // RFC 7009 §2.2: the response is identical, so the caller learns nothing about the token.
      expect(result).toEqual({ revoked: true });
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
      // The token verified as an access JWT, so it never falls through to the refresh lookup.
      expect(refreshTokenRepo.find).not.toHaveBeenCalled();
    });

    it('refresh token whose paired access row was issued to ANOTHER client: silent success, nothing revoked', async () => {
      accessTokenRepo.findById.mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        accountId: ACCOUNT_ID,
        clientId: 'cli-of-another-application',
      });

      const result = await service.main(buildInput());

      expect(result).toEqual({ revoked: true });
      expect(refreshTokenRepo.updateById).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
    });
  });

  describe('retention gap (access rows are purged long before refresh rows expire)', () => {
    it('still revokes the refresh row and succeeds when the paired access row is gone', async () => {
      accessTokenRepo.findById.mockResolvedValue(null);

      const result = await service.main(buildInput());

      expect(result).toEqual({ revoked: true });
      expect(refreshTokenRepo.updateById).toHaveBeenCalledWith({
        id: REFRESH_TOKEN_ID,
        isRevoked: true,
      });
      // The no-throw bulk update, never `updateById`, which throws on a missing row.
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).toHaveBeenCalledWith([ACCESS_TOKEN_ID]);
      // No owner is known, so there is nothing to evict.
      expect(cacheInvalidator.invalidate).not.toHaveBeenCalled();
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
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
    });
  });
});
