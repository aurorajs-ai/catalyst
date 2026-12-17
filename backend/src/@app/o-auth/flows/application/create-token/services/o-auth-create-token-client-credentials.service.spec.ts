// Mock bcrypt.compare so fixtures can use plaintext secrets: true only when the presented value
// equals the stored one, which keeps the match / mismatch semantics without real hashes.
vi.mock('bcrypt', () => ({
  compare: vi.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import {
  OAuthApplicationTokenEndpointAuthMethodEnum,
  OAuthCredentialGrantTypeEnum,
} from '@api/graphql.js';
import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
// Sub-barrel imports, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/errors` and
// `domain/ports` are both zero-side-effect (plain error classes; interfaces + Symbol tokens).
import { TokenIssuanceDisabledError } from '@aurora/modules/authentication/domain/errors/index.js';
import { ACCOUNT_LOADER, JWT_SIGNER } from '@aurora/modules/authentication/domain/ports/index.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock, MockInstance } from 'vitest';
import {
  InvalidClientError,
  TokenIssuanceUnavailableError,
  UnauthorizedClientError,
} from '../../../domain/errors/index.js';
import type { OAuthCreateTokenClientCredentialsInput } from '../../../domain/flows.types.js';
import { OAuthCreateTokenClientCredentialsService } from './o-auth-create-token-client-credentials.service.js';

const APPLICATION_CODE = 'ACME';
const APPLICATION_SECRET = 'top-secret-12345';
const CC_CLIENT_ID = 'cc-client-1111-1111-1111-111111111111';
const SERVICE_ID = 'service-0000-0000-0000-000000000001';

const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
  clients: [
    { id: 'code-client-0000', grantType: 'AUTHORIZATION_CODE', isActive: true },
    { id: CC_CLIENT_ID, grantType: 'CLIENT_CREDENTIALS', isActive: true },
  ],
  ...overrides,
});

const buildServiceAccount = (overrides: Record<string, unknown> = {}) => ({
  id: SERVICE_ID,
  clientId: CC_CLIENT_ID,
  isActive: true,
  user: null,
  dPermissions: { all: ['iam.tag.get'] },
  ...overrides,
});

const buildInput = (
  overrides: Partial<OAuthCreateTokenClientCredentialsInput> = {},
): OAuthCreateTokenClientCredentialsInput => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET,
  clientAuthMethod: 'basic',
  ipAddress: '10.0.0.7',
  userAgent: 'integrator/1.0',
  ...overrides,
});

describe('OAuthCreateTokenClientCredentialsService', () => {
  let service: OAuthCreateTokenClientCredentialsService;
  let findApplication: { main: Mock };
  let accountLoader: { loadById: Mock; loadServiceAccountByClientId: Mock };
  let jwtSigner: { signAccess: Mock; signRefresh: Mock };
  let createAccessToken: { main: Mock };
  let createCredential: { main: Mock };
  let setIdentity: MockInstance;

  const expectNothingSignedOrWritten = () => {
    expect(jwtSigner.signAccess).not.toHaveBeenCalled();
    expect(jwtSigner.signRefresh).not.toHaveBeenCalled();
    expect(createAccessToken.main).not.toHaveBeenCalled();
    expect(createCredential.main).not.toHaveBeenCalled();
  };

  beforeEach(async () => {
    setIdentity = vi.spyOn(RequestContext, 'setIdentity').mockImplementation(() => undefined);
    findApplication = { main: vi.fn().mockResolvedValue(buildApplication()) };
    accountLoader = {
      loadById: vi.fn().mockResolvedValue(buildServiceAccount()),
      loadServiceAccountByClientId: vi
        .fn()
        .mockResolvedValue({ kind: 'found', account: buildServiceAccount() }),
    };
    jwtSigner = {
      signAccess: vi.fn().mockResolvedValue({
        token: 'header.payload.signature',
        expiresAt: new Date(Date.now() + 3_600_000),
      }),
      signRefresh: vi.fn(),
    };
    createAccessToken = { main: vi.fn().mockResolvedValue(undefined) };
    createCredential = { main: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateTokenClientCredentialsService,
        { provide: OAuthFindApplicationService, useValue: findApplication },
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: JWT_SIGNER, useValue: jwtSigner },
        { provide: OAuthCreateAccessTokenService, useValue: createAccessToken },
        { provide: OAuthCreateCredentialService, useValue: createCredential },
      ],
    }).compile();

    service = module.get(OAuthCreateTokenClientCredentialsService);
  });

  // In `afterEach`: a failing assertion before an inline restore would leak the Logger no-op.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('happy path', () => {
    it('signs one access token for the SERVICE account with the application code and the default TTL', async () => {
      await service.main(buildInput());

      expect(jwtSigner.signAccess).toHaveBeenCalledTimes(1);
      // Exact object: no `ttlSeconds` (so JWT_ACCESS_TTL_SECONDS applies) and no `act`.
      expect(jwtSigner.signAccess).toHaveBeenCalledWith({
        sub: SERVICE_ID,
        jti: expect.any(String),
        clientId: APPLICATION_CODE,
      });
    });

    it('persists the access row with the CLIENT_CREDENTIALS client id and the SERVICE account id', async () => {
      const expiresAt = new Date(Date.now() + 3_600_000);
      jwtSigner.signAccess.mockResolvedValue({ token: 'a.b.c', expiresAt });

      await service.main(buildInput());

      const signed = jwtSigner.signAccess.mock.calls[0][0] as { jti: string };
      expect(createAccessToken.main).toHaveBeenCalledTimes(1);
      expect(createAccessToken.main).toHaveBeenCalledWith({
        id: signed.jti,
        clientId: CC_CLIENT_ID,
        accountId: SERVICE_ID,
        isRevoked: false,
        expiresAt,
      });
    });

    it('persists one CLIENT_CREDENTIALS credential row with no refresh token and truncated metadata', async () => {
      await service.main(buildInput({ ipAddress: 'i'.repeat(60), userAgent: 'u'.repeat(300) }));

      const signed = jwtSigner.signAccess.mock.calls[0][0] as { jti: string };
      expect(createCredential.main).toHaveBeenCalledTimes(1);
      expect(createCredential.main).toHaveBeenCalledWith({
        id: expect.any(String),
        grantType: OAuthCredentialGrantTypeEnum.CLIENT_CREDENTIALS,
        accountId: SERVICE_ID,
        accessTokenId: signed.jti,
        refreshTokenId: null,
        ipAddress: 'i'.repeat(45),
        userAgent: 'u'.repeat(255),
      });
    });

    it('keeps null request metadata null', async () => {
      await service.main(buildInput({ ipAddress: null, userAgent: null }));

      expect(createCredential.main).toHaveBeenCalledWith(
        expect.objectContaining({ ipAddress: null, userAgent: null }),
      );
    });

    it('issues no refresh token: no refresh signing (RFC 6749 §4.4.3)', async () => {
      await service.main(buildInput());

      expect(jwtSigner.signRefresh).not.toHaveBeenCalled();
    });

    it('answers { access_token, token_type, expires_in } with no refresh_token key', async () => {
      jwtSigner.signAccess.mockResolvedValue({
        token: 'a.b.c',
        expiresAt: new Date(Date.now() + 3_600_000),
      });

      const response = await service.main(buildInput());

      expect(Object.keys(response).sort()).toEqual(['access_token', 'expires_in', 'token_type']);
      expect(response.access_token).toBe('a.b.c');
      expect(response.token_type).toBe('Bearer');
      expect(response.expires_in).toBeGreaterThan(3_500);
    });

    it('resolves the account WITHOUT the refresh, then refreshes it by id through the loader', async () => {
      await service.main(buildInput());

      expect(accountLoader.loadServiceAccountByClientId).toHaveBeenCalledTimes(1);
      expect(accountLoader.loadServiceAccountByClientId).toHaveBeenCalledWith(CC_CLIENT_ID);
      expect(accountLoader.loadById).toHaveBeenCalledTimes(1);
      expect(accountLoader.loadById).toHaveBeenCalledWith(SERVICE_ID, {
        refreshPermissions: true,
        refreshTenants: true,
      });
    });

    it('sets the resolved SERVICE account as ACCOUNT actor between the lookup and the refreshing load', async () => {
      await service.main(buildInput());

      expect(setIdentity).toHaveBeenCalledTimes(1);
      expect(setIdentity).toHaveBeenCalledWith({
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: SERVICE_ID },
        impersonatedBy: null,
        tenants: [],
      });
      const order = setIdentity.mock.invocationCallOrder[0];
      expect(order).toBeGreaterThan(
        accountLoader.loadServiceAccountByClientId.mock.invocationCallOrder[0],
      );
      expect(order).toBeLessThan(accountLoader.loadById.mock.invocationCallOrder[0]);
    });

    it('accepts a SERVICE account with no linked user', async () => {
      accountLoader.loadServiceAccountByClientId.mockResolvedValue({
        kind: 'found',
        account: buildServiceAccount({ user: null }),
      });
      accountLoader.loadById.mockResolvedValue(buildServiceAccount({ user: null }));

      await expect(service.main(buildInput())).resolves.toBeDefined();
    });
  });

  describe('client authentication and grant authorization', () => {
    it('refuses a NONE application with unauthorized_client and never looks the account up', async () => {
      findApplication.main.mockResolvedValue(
        buildApplication({
          tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.NONE,
          secret: null,
        }),
      );

      await expect(
        service.main(buildInput({ clientSecret: null, clientAuthMethod: 'none' })),
      ).rejects.toBeInstanceOf(UnauthorizedClientError);

      expect(accountLoader.loadServiceAccountByClientId).not.toHaveBeenCalled();
      expect(setIdentity).not.toHaveBeenCalled();
      expectNothingSignedOrWritten();
    });

    it('refuses an application without a CLIENT_CREDENTIALS client with unauthorized_client', async () => {
      findApplication.main.mockResolvedValue(
        buildApplication({
          clients: [{ id: 'code-client-0000', grantType: 'AUTHORIZATION_CODE', isActive: true }],
        }),
      );

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);

      expect(accountLoader.loadServiceAccountByClientId).not.toHaveBeenCalled();
      expect(setIdentity).not.toHaveBeenCalled();
      expectNothingSignedOrWritten();
    });

    it('treats an inactive CLIENT_CREDENTIALS client as nonexistent: unauthorized_client, nothing written', async () => {
      findApplication.main.mockResolvedValue(
        buildApplication({
          clients: [{ id: CC_CLIENT_ID, grantType: 'CLIENT_CREDENTIALS', isActive: false }],
        }),
      );

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);

      expect(accountLoader.loadServiceAccountByClientId).not.toHaveBeenCalled();
      expect(setIdentity).not.toHaveBeenCalled();
      expectNothingSignedOrWritten();
    });

    it('fails with a 500 when the application has two CLIENT_CREDENTIALS clients', async () => {
      vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
      findApplication.main.mockResolvedValue(
        buildApplication({
          clients: [
            { id: 'cc-a', grantType: 'CLIENT_CREDENTIALS', isActive: true },
            { id: 'cc-b', grantType: 'CLIENT_CREDENTIALS', isActive: true },
          ],
        }),
      );

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InternalServerErrorException);

      expectNothingSignedOrWritten();
    });

    it('answers invalid_client for a wrong secret', async () => {
      await expect(service.main(buildInput({ clientSecret: 'wrong' }))).rejects.toBeInstanceOf(
        InvalidClientError,
      );

      expect(accountLoader.loadServiceAccountByClientId).not.toHaveBeenCalled();
      expect(setIdentity).not.toHaveBeenCalled();
      expectNothingSignedOrWritten();
    });

    it('answers invalid_client for an unknown application', async () => {
      findApplication.main.mockResolvedValue(null);

      await expect(service.main(buildInput({ clientId: 'ghost' }))).rejects.toBeInstanceOf(
        InvalidClientError,
      );

      expect(accountLoader.loadServiceAccountByClientId).not.toHaveBeenCalled();
      expect(setIdentity).not.toHaveBeenCalled();
      expectNothingSignedOrWritten();
    });
  });

  describe('service account resolution', () => {
    it('refuses with unauthorized_client when the client has no SERVICE account', async () => {
      accountLoader.loadServiceAccountByClientId.mockResolvedValue({ kind: 'none' });

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);

      expect(setIdentity).not.toHaveBeenCalled();
      expect(accountLoader.loadById).not.toHaveBeenCalled();
      expectNothingSignedOrWritten();
    });

    it('fails with a 500, logging the application, client and count, when two accounts match', async () => {
      const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
      accountLoader.loadServiceAccountByClientId.mockResolvedValue({
        kind: 'ambiguous',
        count: 2,
      });

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InternalServerErrorException);

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining(APPLICATION_CODE));
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining(CC_CLIENT_ID));
      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('2 active SERVICE accounts'));
      expect(setIdentity).not.toHaveBeenCalled();
      expect(accountLoader.loadById).not.toHaveBeenCalled();
      expectNothingSignedOrWritten();
    });

    it('refuses with unauthorized_client when the loaded account turns out inactive', async () => {
      accountLoader.loadServiceAccountByClientId.mockResolvedValue({
        kind: 'found',
        account: buildServiceAccount({ isActive: false }),
      });

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);

      expect(setIdentity).not.toHaveBeenCalled();
      expect(accountLoader.loadById).not.toHaveBeenCalled();
      expectNothingSignedOrWritten();
    });
  });

  describe('signing failures', () => {
    it('translates TokenIssuanceDisabledError into the typed 503 and writes nothing', async () => {
      jwtSigner.signAccess.mockRejectedValue(new TokenIssuanceDisabledError('none'));

      const failure = await service.main(buildInput()).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(TokenIssuanceUnavailableError);
      expect((failure as TokenIssuanceUnavailableError).getStatus()).toBe(503);
      expect(createAccessToken.main).not.toHaveBeenCalled();
      expect(createCredential.main).not.toHaveBeenCalled();
    });

    it('logs and rethrows any other signer error unchanged, not as the 503', async () => {
      const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
      const failure = new Error('private key unreadable');
      jwtSigner.signAccess.mockRejectedValue(failure);

      await expect(service.main(buildInput())).rejects.toBe(failure);

      expect(errorSpy).toHaveBeenCalled();
      expect(createAccessToken.main).not.toHaveBeenCalled();
      expect(createCredential.main).not.toHaveBeenCalled();
    });
  });
});
