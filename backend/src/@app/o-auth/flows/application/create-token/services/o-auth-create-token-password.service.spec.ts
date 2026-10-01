// Mock bcrypt.compare so tests can use plaintext-vs-plaintext fixtures.
// oAuthAuthenticateApplication now uses bcrypt.compare(presented, stored);
// stubbing it to do a simple equality check preserves match/mismatch semantics.
vi.mock('bcrypt', () => ({
  compare: vi.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import { OAuthCredentialGrantTypeEnum } from '@api/graphql.js';
import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
import { OAuthCreateRefreshTokenService } from '@app/o-auth/refresh-token/index.js';
import { oAuthHashRefreshToken } from '@app/o-auth/shared/index.js';
import type { Mock } from 'vitest';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import {
  ACCOUNT_LOADER,
  CREDENTIAL_VERIFIER,
  JWT_SIGNER,
} from '@aurora/modules/authentication/domain/ports/index.js';
import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  InvalidClientError,
  InvalidGrantError,
  UnauthorizedClientError,
} from '../../../domain/errors/index.js';
import type { OAuthCreateTokenPasswordInput } from '../../../domain/flows.types.js';
import { OAuthCreateTokenPasswordService } from './o-auth-create-token-password.service.js';

const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const CLIENT_ID = 'cli-1111-1111-1111-111111111111';
const APPLICATION_CODE = 'aurora';
const APPLICATION_SECRET = 'top-secret-12345';
const REFRESH_VALUE = 'opaque-refresh-token-64-chars-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';

const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  clients: [{ id: CLIENT_ID, grantType: 'PASSWORD' }],
  ...overrides,
});

const buildInput = (
  overrides: Partial<OAuthCreateTokenPasswordInput> = {},
): OAuthCreateTokenPasswordInput => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET,
  username: 'carlos',
  password: 'hunter2',
  ipAddress: '127.0.0.1',
  userAgent: 'curl/8',
  ...overrides,
});

describe('OAuthCreateTokenPasswordService', () => {
  let handler: OAuthCreateTokenPasswordService;
  let credentialVerifier: { verify: Mock };
  let accountLoader: { loadById: Mock };
  let jwtSigner: { signAccess: Mock; signRefresh: Mock };
  let findApplication: { main: Mock };
  let createAccessToken: { main: Mock };
  let createRefreshToken: { main: Mock };
  let createCredential: { main: Mock };

  beforeEach(async () => {
    credentialVerifier = { verify: vi.fn().mockResolvedValue({ accountId: ACCOUNT_ID }) };
    accountLoader = { loadById: vi.fn().mockResolvedValue({ id: ACCOUNT_ID }) };
    jwtSigner = {
      signAccess: vi.fn().mockResolvedValue({
        token: 'header.payload.signature',
        expiresAt: new Date(Date.now() + 3600_000),
      }),
      signRefresh: vi.fn().mockResolvedValue({
        token: REFRESH_VALUE,
        expiresAt: new Date(Date.now() + 2_592_000_000),
      }),
    };
    findApplication = { main: vi.fn().mockResolvedValue(buildApplication()) };
    createAccessToken = { main: vi.fn().mockResolvedValue(undefined) };
    createRefreshToken = { main: vi.fn().mockResolvedValue(undefined) };
    createCredential = { main: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateTokenPasswordService,
        { provide: CREDENTIAL_VERIFIER, useValue: credentialVerifier },
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: JWT_SIGNER, useValue: jwtSigner },
        { provide: OAuthFindApplicationService, useValue: findApplication },
        { provide: OAuthCreateAccessTokenService, useValue: createAccessToken },
        { provide: OAuthCreateRefreshTokenService, useValue: createRefreshToken },
        { provide: OAuthCreateCredentialService, useValue: createCredential },
      ],
    }).compile();

    handler = module.get(OAuthCreateTokenPasswordService);
  });

  describe('golden path', () => {
    it('returns the RFC 6749 §5.1 response shape on success', async () => {
      const result = await handler.main(buildInput());

      expect(result).toEqual({
        access_token: 'header.payload.signature',
        token_type: 'Bearer',
        expires_in: expect.any(Number),
        refresh_token: expect.stringMatching(/^opaque-refresh/),
      });
      expect(result.expires_in).toBeGreaterThan(3500);
      expect(result.expires_in).toBeLessThanOrEqual(3600);
    });

    it('persists rows with the RESOLVED technical client id', async () => {
      await handler.main(buildInput());

      expect(createAccessToken.main).toHaveBeenCalledTimes(1);
      expect(createRefreshToken.main).toHaveBeenCalledTimes(1);
      expect(createCredential.main).toHaveBeenCalledTimes(1);

      expect(createAccessToken.main).toHaveBeenCalledWith(
        expect.objectContaining({ clientId: CLIENT_ID, accountId: ACCOUNT_ID }),
      );
      expect(createCredential.main).toHaveBeenCalledWith(
        expect.objectContaining({
          grantType: OAuthCredentialGrantTypeEnum.PASSWORD,
          accountId: ACCOUNT_ID,
          ipAddress: '127.0.0.1',
          userAgent: 'curl/8',
        }),
      );
    });

    it('truncates userAgent longer than 255 chars', async () => {
      const longUA = 'a'.repeat(300);
      await handler.main(buildInput({ userAgent: longUA }));

      const credentialPayload = createCredential.main.mock.calls[0][0] as { userAgent: string };
      expect(credentialPayload.userAgent).toHaveLength(255);
    });
  });

  describe('token storage and claims (design D2, D3)', () => {
    it('signs the JWT with the access row id as jti and the Basic application code as client', async () => {
      await handler.main(buildInput());

      const accessRow = createAccessToken.main.mock.calls[0][0] as { id: string };
      expect(jwtSigner.signAccess).toHaveBeenCalledWith({
        sub: ACCOUNT_ID,
        jti: accessRow.id,
        clientId: APPLICATION_CODE,
      });
    });

    it('persists no access JWT value and no access name', async () => {
      await handler.main(buildInput());

      const accessRow = createAccessToken.main.mock.calls[0][0] as Record<string, unknown>;
      expect(accessRow).not.toHaveProperty('token');
      expect(accessRow).not.toHaveProperty('name');
      expect(JSON.stringify(accessRow)).not.toContain('header.payload.signature');
    });

    it('stores only the SHA-256 digest of the refresh token, in a brand-new family', async () => {
      await handler.main(buildInput());

      const refreshRow = createRefreshToken.main.mock.calls[0][0] as Record<string, unknown>;
      expect(refreshRow.tokenHash).toBe(oAuthHashRefreshToken(REFRESH_VALUE));
      expect(refreshRow).not.toHaveProperty('token');
      expect(JSON.stringify(refreshRow)).not.toContain(REFRESH_VALUE);
      expect(refreshRow.familyId).toEqual(expect.stringMatching(/^[0-9a-f-]{36}$/));
    });

    it('starts a different family on every grant', async () => {
      await handler.main(buildInput());
      await handler.main(buildInput());

      const first = createRefreshToken.main.mock.calls[0][0] as { familyId: string };
      const second = createRefreshToken.main.mock.calls[1][0] as { familyId: string };
      expect(first.familyId).not.toBe(second.familyId);
    });
  });

  describe('invalid_client', () => {
    it('throws InvalidClientError when the application code is not found', async () => {
      findApplication.main.mockRejectedValue(new Error('NotFound'));

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(credentialVerifier.verify).not.toHaveBeenCalled();
    });

    it('throws InvalidClientError when the application secret does not match', async () => {
      findApplication.main.mockResolvedValue(buildApplication({ secret: 'different-secret' }));

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(credentialVerifier.verify).not.toHaveBeenCalled();
    });
  });

  describe('unauthorized_client', () => {
    it('throws UnauthorizedClientError when the application has no PASSWORD client', async () => {
      findApplication.main.mockResolvedValue(
        buildApplication({ clients: [{ id: 'other', grantType: 'REFRESH_TOKEN' }] }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);
      expect(credentialVerifier.verify).not.toHaveBeenCalled();
    });
  });

  describe('ambiguous configuration', () => {
    it('throws InternalServerErrorException when more than one PASSWORD client is linked', async () => {
      findApplication.main.mockResolvedValue(
        buildApplication({
          clients: [
            { id: 'cli-a', grantType: 'PASSWORD' },
            { id: 'cli-b', grantType: 'PASSWORD' },
          ],
        }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InternalServerErrorException);
      expect(credentialVerifier.verify).not.toHaveBeenCalled();
    });
  });

  describe('refreshPermissions flag', () => {
    it('calls accountLoader.loadById with { refreshPermissions: true } at step 3', async () => {
      await handler.main(buildInput());

      expect(accountLoader.loadById).toHaveBeenCalledWith(
        ACCOUNT_ID,
        expect.objectContaining({ refreshPermissions: true }),
      );
    });
  });

  describe('refreshTenants flag', () => {
    it('calls accountLoader.loadById with refreshTenants: true at step 3', async () => {
      await handler.main(buildInput());

      expect(accountLoader.loadById).toHaveBeenCalledWith(ACCOUNT_ID, {
        refreshPermissions: true,
        refreshTenants: true,
      });
    });
  });

  describe('invalid_grant', () => {
    it('throws InvalidGrantError when credentialVerifier returns null (user not found / wrong password / inactive)', async () => {
      credentialVerifier.verify.mockResolvedValue(null);

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(createAccessToken.main).not.toHaveBeenCalled();
    });

    it('throws InvalidGrantError when accountLoader returns null after verify (race condition)', async () => {
      accountLoader.loadById.mockResolvedValue(null);

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(createAccessToken.main).not.toHaveBeenCalled();
    });
  });
});
