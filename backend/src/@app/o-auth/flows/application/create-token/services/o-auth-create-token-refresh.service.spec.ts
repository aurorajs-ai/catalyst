// Mock bcrypt.compare so tests can use plaintext-vs-plaintext fixtures.
// oAuthAuthenticateApplication now uses bcrypt.compare(presented, stored);
// stubbing it to do a simple equality check preserves match/mismatch semantics.
vi.mock('bcrypt', () => ({
  compare: vi.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import {
  OAuthApplicationTokenEndpointAuthMethodEnum,
  OAuthCredentialGrantTypeEnum,
} from '@api/graphql.js';
import {
  OAuthCreateAccessTokenService,
  OAuthDrizzleAccessTokenRepository,
} from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
import {
  OAuthCreateRefreshTokenService,
  OAuthDrizzleRefreshTokenRepository,
} from '@app/o-auth/refresh-token/index.js';
import { oAuthHashRefreshToken } from '@app/o-auth/shared/index.js';
import { REQUEST_CONTEXT_ACTOR_KIND, RequestContext } from '@aurorajs.dev/core-back';
import type { Mock, MockInstance } from 'vitest';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { ACCOUNT_LOADER, JWT_SIGNER } from '@aurora/modules/authentication/domain/ports/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import {
  InvalidClientError,
  InvalidGrantError,
  InvalidTargetError,
  UnauthorizedClientError,
} from '../../../domain/errors/index.js';
import type { OAuthCreateTokenRefreshInput } from '../../../domain/flows.types.js';
import { OAuthCreateTokenRefreshService } from './o-auth-create-token-refresh.service.js';

const ACCOUNT_ID = 'acc-1111-1111-1111-111111111111';
const CLIENT_ID = 'cli-1111-1111-1111-111111111111';
const OTHER_APP_CLIENT_ID = 'cli-9999-9999-9999-999999999999';
const APPLICATION_CODE = 'aurora';
const APPLICATION_SECRET = 'top-secret-12345';
const ACCESS_TOKEN_ID = 'tok-1111-1111-1111-111111111111';
const REFRESH_TOKEN_ID = 'ref-1111-1111-1111-111111111111';
const AUTH_CODE_ID = 'cod-1111-1111-1111-111111111111';
const PRESENTED_REFRESH_TOKEN = 'opaque-refresh-token-value';
const NEW_REFRESH_TOKEN = 'new-opaque-refresh-XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';

/** Confidential application whose only client is the AUTHORIZATION_CODE client. */
const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-1111-1111-1111-111111111111',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
  clients: [{ id: CLIENT_ID, grantType: 'AUTHORIZATION_CODE', isActive: true }],
  ...overrides,
});

const buildInput = (
  overrides: Partial<OAuthCreateTokenRefreshInput> = {},
): OAuthCreateTokenRefreshInput => ({
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET as string | null,
  clientAuthMethod: 'basic',
  refreshToken: PRESENTED_REFRESH_TOKEN,
  ipAddress: '127.0.0.1',
  userAgent: 'curl/8',
  ...overrides,
});

const futureDate = (): Date => new Date(Date.now() + 30 * 24 * 3_600_000);
const pastDate = (): Date => new Date(Date.now() - 1000);

const buildRefreshRow = (overrides: Record<string, unknown> = {}) => ({
  id: REFRESH_TOKEN_ID,
  accessTokenId: ACCESS_TOKEN_ID,
  authorizationCodeId: AUTH_CODE_ID,
  tokenHash: oAuthHashRefreshToken(PRESENTED_REFRESH_TOKEN),
  isRevoked: false,
  expiresAt: futureDate(),
  ...overrides,
});

describe('OAuthCreateTokenRefreshService', () => {
  let handler: OAuthCreateTokenRefreshService;
  let accountLoader: { loadById: Mock };
  let jwtSigner: { signAccess: Mock; signRefresh: Mock };
  let findApplication: { main: Mock };
  let refreshTokenRepo: { find: Mock; revokeIfActive: Mock; revokeByAuthorizationCode: Mock };
  let accessTokenRepo: { findById: Mock; revokeByIds: Mock };
  let createAccessToken: { main: Mock };
  let createRefreshToken: { main: Mock };
  let createCredential: { main: Mock };
  let setIdentity: MockInstance;

  /** Asserts that nothing was issued: no JWT signed, no row written. */
  const expectNothingIssued = (): void => {
    expect(jwtSigner.signAccess).not.toHaveBeenCalled();
    expect(createAccessToken.main).not.toHaveBeenCalled();
    expect(createRefreshToken.main).not.toHaveBeenCalled();
    expect(createCredential.main).not.toHaveBeenCalled();
  };

  beforeEach(async () => {
    setIdentity = vi.spyOn(RequestContext, 'setIdentity').mockImplementation(() => undefined);
    accountLoader = { loadById: vi.fn().mockResolvedValue({ id: ACCOUNT_ID, isActive: true }) };
    jwtSigner = {
      signAccess: vi.fn().mockResolvedValue({
        token: 'new.access.jwt',
        expiresAt: new Date(Date.now() + 3_600_000),
      }),
      signRefresh: vi.fn().mockResolvedValue({
        token: NEW_REFRESH_TOKEN,
        expiresAt: new Date(Date.now() + 2_592_000_000),
      }),
    };
    // Default: a confidential application with one AUTHORIZATION_CODE client.
    findApplication = { main: vi.fn().mockResolvedValue(buildApplication()) };
    refreshTokenRepo = {
      find: vi.fn().mockResolvedValue(buildRefreshRow()),
      revokeIfActive: vi.fn().mockResolvedValue(true),
      revokeByAuthorizationCode: vi.fn().mockResolvedValue([]),
    };
    // access row carries the issuing client id (CLIENT_ID — same app).
    accessTokenRepo = {
      findById: vi.fn().mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        clientId: CLIENT_ID,
        accountId: ACCOUNT_ID,
      }),
      revokeByIds: vi.fn().mockResolvedValue(undefined),
    };
    createAccessToken = { main: vi.fn().mockResolvedValue(undefined) };
    createRefreshToken = { main: vi.fn().mockResolvedValue(undefined) };
    createCredential = { main: vi.fn().mockResolvedValue(undefined) };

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

  describe('golden path — the app has no REFRESH_TOKEN-typed client (RFC §6 regression)', () => {
    /**
     * REGRESSION TEST: with the OLD code, this throws UnauthorizedClientError because the app
     * has no REFRESH_TOKEN-typed client. RFC 6749 §6 says the refresh token is bound to the
     * issuing client — we reuse that client, NOT look for a REFRESH_TOKEN-typed one.
     */
    it('succeeds when the app has no REFRESH_TOKEN-typed client and the access row was issued by its client', async () => {
      const result = await handler.main(buildInput());

      expect(result).toEqual({
        access_token: 'new.access.jwt',
        token_type: 'Bearer',
        expires_in: expect.any(Number),
        refresh_token: NEW_REFRESH_TOKEN,
      });
    });

    it('issues the new access row with the ISSUING client id (not a REFRESH_TOKEN-typed client)', async () => {
      await handler.main(buildInput());

      expect(createAccessToken.main).toHaveBeenCalledWith(
        expect.objectContaining({ clientId: CLIENT_ID, accountId: ACCOUNT_ID }),
      );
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

  describe('lookup by digest (design D3)', () => {
    it('resolves the row by the SHA-256 digest of the presented token, with no masked-property exemption', async () => {
      await handler.main(buildInput());

      const [findArgs] = refreshTokenRepo.find.mock.calls[0];
      expect(findArgs.queryStatement.where).toEqual({
        tokenHash: { eq: oAuthHashRefreshToken(PRESENTED_REFRESH_TOKEN) },
      });
      expect(findArgs.exemption).toBeUndefined();
      expect(JSON.stringify(findArgs)).not.toContain(PRESENTED_REFRESH_TOKEN);
      expect(accessTokenRepo.findById).toHaveBeenCalledWith(ACCESS_TOKEN_ID);
    });
  });

  describe('rotation (design D4)', () => {
    it('revokes the old pair atomically BEFORE issuing the new one', async () => {
      const order: string[] = [];
      refreshTokenRepo.revokeIfActive.mockImplementation(() => {
        order.push('revokeIfActive');
        return Promise.resolve(true);
      });
      accessTokenRepo.revokeByIds.mockImplementation(() => {
        order.push('revokeAccess');
        return Promise.resolve();
      });
      jwtSigner.signAccess.mockImplementation(() => {
        order.push('sign');
        return Promise.resolve({ token: 'new.access.jwt', expiresAt: futureDate() });
      });

      await handler.main(buildInput());

      expect(refreshTokenRepo.revokeIfActive).toHaveBeenCalledWith(REFRESH_TOKEN_ID);
      expect(accessTokenRepo.revokeByIds).toHaveBeenCalledWith([ACCESS_TOKEN_ID]);
      expect(order).toEqual(['revokeIfActive', 'revokeAccess', 'sign']);
    });

    it('persists a credential with grantType=REFRESH_TOKEN', async () => {
      await handler.main(buildInput());

      expect(createCredential.main).toHaveBeenCalledWith(
        expect.objectContaining({
          grantType: OAuthCredentialGrantTypeEnum.REFRESH_TOKEN,
          accountId: ACCOUNT_ID,
        }),
      );
    });

    it('the new refresh row inherits the authorization code and stores only the digest', async () => {
      await handler.main(buildInput());

      const refreshRow = createRefreshToken.main.mock.calls[0][0] as Record<string, unknown>;
      expect(refreshRow.authorizationCodeId).toBe(AUTH_CODE_ID);
      expect(refreshRow).not.toHaveProperty('familyId');
      expect(refreshRow.tokenHash).toBe(oAuthHashRefreshToken(NEW_REFRESH_TOKEN));
      expect(refreshRow).not.toHaveProperty('token');
      expect(JSON.stringify(refreshRow)).not.toContain(NEW_REFRESH_TOKEN);
    });

    it('signs the access JWT with the access row id as jti and the Basic application code as client', async () => {
      await handler.main(buildInput());

      const accessRow = createAccessToken.main.mock.calls[0][0] as Record<string, unknown>;
      expect(jwtSigner.signAccess).toHaveBeenCalledWith({
        sub: ACCOUNT_ID,
        jti: accessRow.id,
        clientId: APPLICATION_CODE,
      });
      // The JWT value is never persisted.
      expect(accessRow).not.toHaveProperty('token');
      expect(accessRow).not.toHaveProperty('name');
    });

    it('links the new refresh row to the new access row', async () => {
      await handler.main(buildInput());

      const accessRow = createAccessToken.main.mock.calls[0][0] as { id: string };
      const refreshRow = createRefreshToken.main.mock.calls[0][0] as { accessTokenId: string };
      expect(refreshRow.accessTokenId).toBe(accessRow.id);
    });
  });

  describe('audience carry-over (RFC 8707)', () => {
    const MCP_URL = 'https://erp.example/mcp';

    const mcpAccessRow = () => ({
      id: ACCESS_TOKEN_ID,
      clientId: CLIENT_ID,
      accountId: ACCOUNT_ID,
      audience: MCP_URL,
    });

    it('signs the new access token for the audience of the rotated row and records it', async () => {
      accessTokenRepo.findById.mockResolvedValue(mcpAccessRow());

      await handler.main(buildInput({ resource: MCP_URL }));

      const newRow = createAccessToken.main.mock.calls[0][0] as { id: string };
      expect(jwtSigner.signAccess).toHaveBeenCalledWith({
        sub: ACCOUNT_ID,
        jti: newRow.id,
        clientId: APPLICATION_CODE,
        audience: MCP_URL,
      });
      expect(createAccessToken.main).toHaveBeenCalledWith(
        expect.objectContaining({ audience: MCP_URL }),
      );
    });

    it('carries the audience over when the request names no resource', async () => {
      accessTokenRepo.findById.mockResolvedValue(mcpAccessRow());

      await handler.main(buildInput());

      expect(jwtSigner.signAccess).toHaveBeenCalledWith(
        expect.objectContaining({ audience: MCP_URL }),
      );
    });

    it('refuses a different resource with invalid_target before rotating or revoking anything', async () => {
      accessTokenRepo.findById.mockResolvedValue(mcpAccessRow());

      await expect(
        handler.main(buildInput({ resource: 'https://other.example/api' })),
      ).rejects.toBeInstanceOf(InvalidTargetError);

      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
      expect(refreshTokenRepo.revokeByAuthorizationCode).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
      expectNothingIssued();
    });

    it('refuses a resource for a pair whose access row has no audience', async () => {
      accessTokenRepo.findById.mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        clientId: CLIENT_ID,
        accountId: ACCOUNT_ID,
        audience: null,
      });

      await expect(handler.main(buildInput({ resource: MCP_URL }))).rejects.toBeInstanceOf(
        InvalidTargetError,
      );
      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
    });

    it('keeps aud = client_id and a null audience for a pair with no audience', async () => {
      await handler.main(buildInput());

      const [signed] = jwtSigner.signAccess.mock.calls[0];
      expect(signed.audience).toBeUndefined();
      expect(createAccessToken.main).toHaveBeenCalledWith(
        expect.objectContaining({ audience: null }),
      );
    });
  });

  describe('reuse detection (design D4)', () => {
    it('a revoked row revokes every refresh token of the code and its paired access tokens, then invalid_grant', async () => {
      refreshTokenRepo.find.mockResolvedValue(buildRefreshRow({ isRevoked: true }));
      refreshTokenRepo.revokeByAuthorizationCode.mockResolvedValue(['acc-a', 'acc-b']);

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(refreshTokenRepo.revokeByAuthorizationCode).toHaveBeenCalledWith(AUTH_CODE_ID);
      expect(accessTokenRepo.revokeByIds).toHaveBeenCalledWith(['acc-a', 'acc-b']);
      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
      expectNothingIssued();
    });
  });

  describe('concurrent rotation (design D4)', () => {
    it('the loser of the conditional update gets invalid_grant, with no issuance and NO revocation by code', async () => {
      refreshTokenRepo.revokeIfActive.mockResolvedValue(false);

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(refreshTokenRepo.revokeByAuthorizationCode).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
      expectNothingIssued();
    });
  });

  describe('inactive account', () => {
    it('is invalid_grant, with the presented row left unrotated and nothing issued', async () => {
      accountLoader.loadById.mockResolvedValue({ id: ACCOUNT_ID, isActive: false });

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
      expectNothingIssued();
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

  describe('public client (tokenEndpointAuthMethod NONE)', () => {
    const publicApplication = () =>
      buildApplication({
        secret: null,
        tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.NONE,
      });

    it('refreshes with the client_id alone and no secret', async () => {
      findApplication.main.mockResolvedValue(publicApplication());

      const result = await handler.main(
        buildInput({ clientSecret: null, clientAuthMethod: 'none' }),
      );

      expect(result.refresh_token).toBe(NEW_REFRESH_TOKEN);
      expect(createCredential.main).toHaveBeenCalledWith(
        expect.objectContaining({ grantType: OAuthCredentialGrantTypeEnum.REFRESH_TOKEN }),
      );
    });

    it('rejects a public client that presents Basic credentials, before touching the token', async () => {
      findApplication.main.mockResolvedValue(publicApplication());

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.find).not.toHaveBeenCalled();
    });
  });

  describe('invalid_client', () => {
    it('throws InvalidClientError when the application is not found', async () => {
      findApplication.main.mockRejectedValue(new Error('NotFound'));
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(refreshTokenRepo.find).not.toHaveBeenCalled();
    });

    it('throws InvalidClientError when the application secret mismatches', async () => {
      findApplication.main.mockResolvedValue(buildApplication({ secret: 'wrong' }));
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
        clientId: OTHER_APP_CLIENT_ID, // not in buildApplication().clients
        accountId: ACCOUNT_ID,
      });

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);
      // Binding check must happen before rotation.
      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
    });
  });

  describe('unauthorized_client — inactive issuing client', () => {
    it('treats an inactive issuing client exactly like one that does not belong, before any rotation', async () => {
      findApplication.main.mockResolvedValue(
        buildApplication({
          clients: [{ id: CLIENT_ID, grantType: 'AUTHORIZATION_CODE', isActive: false }],
        }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);

      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
      expect(refreshTokenRepo.revokeByAuthorizationCode).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
    });
  });

  describe('invalid_grant', () => {
    it('throws when the refresh token does not exist', async () => {
      refreshTokenRepo.find.mockResolvedValue(null);
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
      expect(refreshTokenRepo.revokeByAuthorizationCode).not.toHaveBeenCalled();
    });

    it('throws when the refresh token is expired', async () => {
      refreshTokenRepo.find.mockResolvedValue(buildRefreshRow({ expiresAt: pastDate() }));
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
    });

    it('throws when the linked access token row is missing', async () => {
      accessTokenRepo.findById.mockResolvedValue(null);
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
    });

    it('throws when the paired access row is already revoked (account-wide revocation mid-flight), rotating nothing', async () => {
      accessTokenRepo.findById.mockResolvedValue({
        id: ACCESS_TOKEN_ID,
        clientId: CLIENT_ID,
        accountId: ACCOUNT_ID,
        isRevoked: true,
      });

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
      expectNothingIssued();
    });

    it('throws when the account no longer loads (account deleted post-issuance)', async () => {
      accountLoader.loadById.mockResolvedValue(null);
      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      // Account loading is verified BEFORE revocation, so the old tokens stay untouched.
      expect(refreshTokenRepo.revokeIfActive).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
    });
  });

  describe('request-context actor (the token endpoint is public: no guard sets one)', () => {
    it('sets the account of the validated refresh token as ACCOUNT actor BEFORE the account load that may write dPermissions', async () => {
      await handler.main(buildInput());

      expect(setIdentity).toHaveBeenCalledTimes(1);
      expect(setIdentity).toHaveBeenCalledWith({
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: ACCOUNT_ID },
        impersonatedBy: null,
        tenants: [],
      });
      expect(setIdentity.mock.invocationCallOrder[0]).toBeLessThan(
        accountLoader.loadById.mock.invocationCallOrder[0],
      );
    });

    it.each([
      ['unknown token', () => refreshTokenRepo.find.mockResolvedValue(null)],
      [
        'expired token',
        () => refreshTokenRepo.find.mockResolvedValue(buildRefreshRow({ expiresAt: pastDate() })),
      ],
      [
        'revoked (reused) token',
        () => refreshTokenRepo.find.mockResolvedValue(buildRefreshRow({ isRevoked: true })),
      ],
      ['missing access row', () => accessTokenRepo.findById.mockResolvedValue(null)],
      [
        'revoked access row',
        () =>
          accessTokenRepo.findById.mockResolvedValue({
            id: ACCESS_TOKEN_ID,
            clientId: CLIENT_ID,
            accountId: ACCOUNT_ID,
            isRevoked: true,
          }),
      ],
      ['invalid client authentication', () => findApplication.main.mockResolvedValue(null)],
    ])('never sets an actor when the grant fails: %s', async (_name, arrange) => {
      arrange();

      await expect(handler.main(buildInput())).rejects.toThrow();

      expect(setIdentity).not.toHaveBeenCalled();
      expect(accountLoader.loadById).not.toHaveBeenCalled();
    });
  });
});
