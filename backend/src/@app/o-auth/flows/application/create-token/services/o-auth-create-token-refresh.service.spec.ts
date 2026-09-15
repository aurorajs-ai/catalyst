// Mock bcrypt.compare so tests can use plaintext-vs-plaintext fixtures.
// oAuthAuthenticateApplication now uses bcrypt.compare(presented, stored);
// stubbing it to do a simple equality check preserves match/mismatch semantics.
jest.mock('bcrypt', () => ({
  compare: jest.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import { OAuthCredentialGrantTypeEnum } from '@api/graphql';
import {
  OAuthCreateAccessTokenService,
  OAuthDrizzleAccessTokenRepository,
} from '@app/o-auth/access-token';
import { OAuthFindApplicationService } from '@app/o-auth/application';
import { OAuthCreateCredentialService } from '@app/o-auth/credential';
import {
  OAuthCreateRefreshTokenService,
  OAuthDrizzleRefreshTokenRepository,
} from '@app/o-auth/refresh-token';
// Deep import — the '@aurora/modules' barrel drags the authentication module's
// jwks-rsa/jose ESM chain, which ts-jest cannot parse (pre-existing limitation).
import { ACCOUNT_LOADER, JWT_SIGNER } from '@aurora/modules/authentication/domain/ports';
import { Test, TestingModule } from '@nestjs/testing';
import {
  InvalidClientError,
  InvalidGrantError,
  UnauthorizedClientError,
} from '../../../domain/errors';
import type { OAuthCreateTokenRefreshInput } from '../../../domain/flows.types';
import { OAuthCreateTokenRefreshService } from './o-auth-create-token-refresh.service';

const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const PASSWORD_CLIENT_ID = 'cli-1111-1111-1111-111111111111';
const OTHER_APP_CLIENT_ID = 'cli-9999-9999-9999-999999999999';
const APPLICATION_CODE = 'aurora';
const APPLICATION_SECRET = 'top-secret-12345';
const ACCESS_TOKEN_ID = 'tok-1111-1111-1111-111111111111';
const REFRESH_TOKEN_ID = 'ref-1111-1111-1111-111111111111';

/** Application that only has a PASSWORD client — the production scenario that triggered the bug. */
const buildApplicationPasswordOnly = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  clients: [{ id: PASSWORD_CLIENT_ID, grantType: 'PASSWORD' }],
  ...overrides,
});

const buildInput = (
  overrides: Partial<OAuthCreateTokenRefreshInput> = {},
): OAuthCreateTokenRefreshInput => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET,
  refreshToken: 'opaque-refresh-token-value',
  ipAddress: '127.0.0.1',
  userAgent: 'curl/8',
  ...overrides,
});

const futureDate = (): Date => new Date(Date.now() + 30 * 24 * 3_600_000);
const pastDate = (): Date => new Date(Date.now() - 1000);

describe('OAuthCreateTokenRefreshService', () => {
  let handler: OAuthCreateTokenRefreshService;
  let accountLoader: { loadById: jest.Mock };
  let jwtSigner: { signAccess: jest.Mock; signRefresh: jest.Mock };
  let findApplication: { main: jest.Mock };
  let refreshTokenRepo: { find: jest.Mock; updateById: jest.Mock };
  let accessTokenRepo: { findById: jest.Mock; updateById: jest.Mock };
  let createAccessToken: { main: jest.Mock };
  let createRefreshToken: { main: jest.Mock };
  let createCredential: { main: jest.Mock };

  beforeEach(async () => {
    accountLoader = { loadById: jest.fn().mockResolvedValue({ id: ACCOUNT_ID }) };
    jwtSigner = {
      signAccess: jest.fn().mockResolvedValue({
        token: 'new.access.jwt',
        expiresAt: new Date(Date.now() + 3_600_000),
      }),
      signRefresh: jest.fn().mockResolvedValue({
        token: 'new-opaque-refresh-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
        expiresAt: new Date(Date.now() + 2_592_000_000),
      }),
    };
    // Default: app has only a PASSWORD client — the production scenario.
    findApplication = { main: jest.fn().mockResolvedValue(buildApplicationPasswordOnly()) };
    refreshTokenRepo = {
      find: jest.fn().mockResolvedValue({
        id: REFRESH_TOKEN_ID,
        accessTokenId: ACCESS_TOKEN_ID,
        isRevoked: false,
        expiresAt: futureDate(),
      }),
      updateById: jest.fn().mockResolvedValue(undefined),
    };
    // access row carries the issuing client id (PASSWORD_CLIENT_ID — same app).
    accessTokenRepo = {
      findById: jest.fn().mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        clientId: PASSWORD_CLIENT_ID,
        accountId: ACCOUNT_ID,
      }),
      updateById: jest.fn().mockResolvedValue(undefined),
    };
    createAccessToken = { main: jest.fn().mockResolvedValue(undefined) };
    createRefreshToken = { main: jest.fn().mockResolvedValue(undefined) };
    createCredential = { main: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateTokenRefreshService,
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: JWT_SIGNER, useValue: jwtSigner },
        { provide: OAuthFindApplicationService, useValue: findApplication },
        { provide: OAuthDrizzleRefreshTokenRepository, useValue: refreshTokenRepo },
        { provide: OAuthDrizzleAccessTokenRepository, useValue: accessTokenRepo },
        { provide: OAuthCreateAccessTokenService, useValue: createAccessToken },
        { provide: OAuthCreateRefreshTokenService, useValue: createRefreshToken },
        { provide: OAuthCreateCredentialService, useValue: createCredential },
      ],
    }).compile();

    handler = module.get(OAuthCreateTokenRefreshService);
  });

  describe('golden path — app has only a PASSWORD client (production scenario, RFC §6 regression)', () => {
    /**
     * REGRESSION TEST: with the OLD code, this throws UnauthorizedClientError because the app
     * has no REFRESH_TOKEN-typed client. RFC 6749 §6 says the refresh token is bound to the
     * issuing client — we reuse that client, NOT look for a REFRESH_TOKEN-typed one.
     */
    it('succeeds when the app has only a PASSWORD client and the access row was issued by that client', async () => {
      const result = await handler.main(buildInput());

      expect(result).toEqual({
        access_token: 'new.access.jwt',
        token_type: 'Bearer',
        expires_in: expect.any(Number),
        refresh_token: expect.stringMatching(/^new-opaque-refresh/),
      });
    });

    it('issues new tokens with the ISSUING client id (not a REFRESH_TOKEN-typed client)', async () => {
      await handler.main(buildInput());

      // The new access token must carry the issuing client id from the access row,
      // NOT a separately resolved REFRESH_TOKEN client.
      expect(createAccessToken.main).toHaveBeenCalledWith(
        expect.objectContaining({ clientId: PASSWORD_CLIENT_ID, accountId: ACCOUNT_ID }),
      );
    });

    it('rotates: revokes old pair, issues new pair, persists credential with grantType=REFRESH_TOKEN', async () => {
      await handler.main(buildInput());

      // Drizzle port: single-use rotation via repository.updateById (parameterized by id).
      expect(refreshTokenRepo.updateById).toHaveBeenCalledWith({
        id: REFRESH_TOKEN_ID,
        isRevoked: true,
      });
      expect(accessTokenRepo.updateById).toHaveBeenCalledWith({
        id: ACCESS_TOKEN_ID,
        isRevoked: true,
      });
      expect(createCredential.main).toHaveBeenCalledWith(
        expect.objectContaining({
          grantType: OAuthCredentialGrantTypeEnum.REFRESH_TOKEN,
          accountId: ACCOUNT_ID,
        }),
      );
    });

    it('looks up the refresh token via the Aurora Query DSL (where.token.eq) and the access row via findById', async () => {
      await handler.main(buildInput());

      const [findArgs] = refreshTokenRepo.find.mock.calls[0];
      expect(findArgs.queryStatement).not.toHaveProperty('include');
      expect(findArgs.queryStatement.where).toEqual({
        token: { eq: 'opaque-refresh-token-value' },
      });
      expect(accessTokenRepo.findById).toHaveBeenCalledWith(ACCESS_TOKEN_ID);
    });

    it('passes a masked-property-query-guard exemption naming "token" with a written reason', async () => {
      await handler.main(buildInput());

      const [findArgs] = refreshTokenRepo.find.mock.calls[0];
      expect(findArgs.exemption).toBeDefined();
      expect(findArgs.exemption.aggregate).toBe('OAuthRefreshToken');
      expect(findArgs.exemption.properties).toEqual(['token']);
      expect(typeof findArgs.exemption.reason).toBe('string');
      expect(findArgs.exemption.reason.length).toBeGreaterThan(0);
    });

    it('truncates userAgent longer than 255 chars', async () => {
      const longUA = 'a'.repeat(300);
      await handler.main(buildInput({ userAgent: longUA }));

      const credentialPayload = createCredential.main.mock.calls[0][0] as {
        userAgent: string;
      };
      expect(credentialPayload.userAgent).toHaveLength(255);
    });
  });

  describe('refreshPermissions flag', () => {
    it('calls accountLoader.loadById with { refreshPermissions: true } at step 5', async () => {
      await handler.main(buildInput());

      expect(accountLoader.loadById).toHaveBeenCalledWith(
        ACCOUNT_ID,
        expect.objectContaining({ refreshPermissions: true }),
      );
    });
  });

  describe('refreshTenants flag', () => {
    it('calls accountLoader.loadById with refreshTenants: true at step 5', async () => {
      await handler.main(buildInput());

      expect(accountLoader.loadById).toHaveBeenCalledWith(ACCOUNT_ID, {
        refreshPermissions: true,
        refreshTenants: true,
      });
    });
  });

  describe('invalid_client', () => {
    it('throws InvalidClientError when the application is not found', async () => {
      findApplication.main.mockRejectedValue(new Error('NotFound'));
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.find).not.toHaveBeenCalled();
    });

    it('throws InvalidClientError when the application secret mismatches', async () => {
      findApplication.main.mockResolvedValue(buildApplicationPasswordOnly({ secret: 'wrong' }));
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.find).not.toHaveBeenCalled();
    });
  });

  describe('unauthorized_client — binding violation (RFC 6749 §10.4)', () => {
    /**
     * The access row's clientId does NOT belong to the authenticated application.
     * This means someone submitted a refresh token issued by a different app — reject it.
     */
    it('throws UnauthorizedClientError when the issuing client does not belong to the authenticated app', async () => {
      // Access row was issued by a client from a DIFFERENT application.
      accessTokenRepo.findById.mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        clientId: OTHER_APP_CLIENT_ID, // not in buildApplicationPasswordOnly().clients
        accountId: ACCOUNT_ID,
      });

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);
      // Binding check must happen before rotation.
      expect(refreshTokenRepo.updateById).not.toHaveBeenCalled();
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
    });
  });

  describe('invalid_grant', () => {
    it('throws when the refresh token does not exist', async () => {
      refreshTokenRepo.find.mockResolvedValue(null);
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(refreshTokenRepo.updateById).not.toHaveBeenCalled();
    });

    it('throws when the refresh token is revoked', async () => {
      refreshTokenRepo.find.mockResolvedValue({
        id: REFRESH_TOKEN_ID,
        accessTokenId: ACCESS_TOKEN_ID,
        isRevoked: true,
        expiresAt: futureDate(),
      });
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(refreshTokenRepo.updateById).not.toHaveBeenCalled();
    });

    it('throws when the refresh token is expired', async () => {
      refreshTokenRepo.find.mockResolvedValue({
        id: REFRESH_TOKEN_ID,
        accessTokenId: ACCESS_TOKEN_ID,
        isRevoked: false,
        expiresAt: pastDate(),
      });
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
    });

    it('throws when the linked access token row is missing', async () => {
      accessTokenRepo.findById.mockResolvedValue(null);
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
    });

    it('throws when the account no longer loads (account deleted post-issuance)', async () => {
      accountLoader.loadById.mockResolvedValue(null);
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      // Account loading is verified BEFORE revocation, so the old tokens stay untouched.
      // The user can re-attempt with the same refresh token if the account is restored.
      expect(refreshTokenRepo.updateById).not.toHaveBeenCalled();
      expect(accessTokenRepo.updateById).not.toHaveBeenCalled();
    });
  });
});
