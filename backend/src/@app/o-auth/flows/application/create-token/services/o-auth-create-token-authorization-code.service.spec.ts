// Mock bcrypt.compare so tests can use plaintext-vs-plaintext fixtures.
// oAuthAuthenticateApplication now uses bcrypt.compare(presented, stored);
// stubbing it to do a simple equality check preserves match/mismatch semantics.
vi.mock('bcrypt', () => ({
  compare: vi.fn((presented: string, stored: string) => Promise.resolve(presented === stored)),
}));

import {
  OAuthApplicationTokenEndpointAuthMethodEnum,
  OAuthClientGrantTypeEnum,
  OAuthCredentialGrantTypeEnum,
} from '@api/graphql.js';
import {
  OAuthCreateAccessTokenService,
  OAuthDrizzleAccessTokenRepository,
} from '@app/o-auth/access-token/index.js';
import { OAuthFindApplicationService } from '@app/o-auth/application/index.js';
import { OAuthDrizzleAuthorizationCodeRepository } from '@app/o-auth/authorization-code/index.js';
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
import { createHash } from 'node:crypto';
import {
  InvalidClientError,
  InvalidGrantError,
  InvalidTargetError,
  UnauthorizedClientError,
} from '../../../domain/errors/index.js';
import type { OAuthCreateTokenAuthorizationCodeInput } from '../../../domain/flows.types.js';
import { OAuthCreateTokenAuthorizationCodeService } from './o-auth-create-token-authorization-code.service.js';

// ────────────────────────────────────────────────────────────────────────────────
// Test fixtures
// ────────────────────────────────────────────────────────────────────────────────

const ACCOUNT_ID = 'acc-2222-2222-2222-222222222222';
const CLIENT_ID = 'cli-2222-2222-2222-222222222222';
const AUTH_CODE_ID = 'cod-2222-2222-2222-222222222222';
const APPLICATION_CODE = 'aurora-hub';
const APPLICATION_SECRET = 'hub-secret-xyz';
const REDIRECT_URI = 'https://satellite.example.com/callback';
const CODE_VALUE = 'dGVzdC1jb2RlLXZhbHVl';
const REFRESH_VALUE = 'opaque-refresh-token-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';

const PKCE_VERIFIER = 'aurora-pkce-verifier-test-1234567890abcdefghij';
const PKCE_CHALLENGE = createHash('sha256').update(PKCE_VERIFIER).digest('base64url');

const buildApplication = (overrides: Record<string, unknown> = {}) => ({
  id: 'app-2222-2222-2222-222222222222',
  code: APPLICATION_CODE,
  secret: APPLICATION_SECRET,
  tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
  clients: [
    { id: CLIENT_ID, grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE, isActive: true },
  ],
  ...overrides,
});

const buildAuthCode = (overrides: Record<string, unknown> = {}) => ({
  id: AUTH_CODE_ID,
  code: CODE_VALUE,
  clientId: CLIENT_ID,
  accountId: ACCOUNT_ID,
  redirectUri: REDIRECT_URI,
  scopes: null,
  codeChallenge: PKCE_CHALLENGE,
  codeChallengeMethod: 'S256',
  expiresAt: new Date(Date.now() + 60_000).toISOString(), // valid: 60s from now
  isUsed: false,
  ...overrides,
});

const buildInput = (
  overrides: Partial<OAuthCreateTokenAuthorizationCodeInput> = {},
): OAuthCreateTokenAuthorizationCodeInput => ({
  code: CODE_VALUE,
  clientId: APPLICATION_CODE,
  clientSecret: APPLICATION_SECRET as string | null,
  clientAuthMethod: 'basic',
  redirectUri: REDIRECT_URI,
  codeVerifier: PKCE_VERIFIER,
  ipAddress: '10.0.0.1',
  userAgent: 'satellite-bff/1.0',
  ...overrides,
});

// ────────────────────────────────────────────────────────────────────────────────
// Test suite
// ────────────────────────────────────────────────────────────────────────────────

describe('OAuthCreateTokenAuthorizationCodeService', () => {
  let service: OAuthCreateTokenAuthorizationCodeService;
  let accountLoader: { loadById: Mock };
  let jwtSigner: { signAccess: Mock; signRefresh: Mock };
  let findApplication: { main: Mock };
  let createAccessToken: { main: Mock };
  let createRefreshToken: { main: Mock };
  let createCredential: { main: Mock };
  let authCodeRepo: { consumeCode: Mock; find: Mock };
  let refreshTokenRepo: { revokeByAuthorizationCode: Mock };
  let accessTokenRepo: { revokeByIds: Mock };
  let setIdentity: MockInstance;

  beforeEach(async () => {
    setIdentity = vi.spyOn(RequestContext, 'setIdentity').mockImplementation(() => undefined);
    accountLoader = { loadById: vi.fn().mockResolvedValue({ id: ACCOUNT_ID, isActive: true }) };
    jwtSigner = {
      signAccess: vi.fn().mockResolvedValue({
        token: 'access.jwt.token',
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
    authCodeRepo = {
      consumeCode: vi.fn().mockResolvedValue(true), // default: successful atomic consume
      find: vi.fn().mockResolvedValue(buildAuthCode()),
    };

    refreshTokenRepo = { revokeByAuthorizationCode: vi.fn().mockResolvedValue([]) };
    accessTokenRepo = { revokeByIds: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateTokenAuthorizationCodeService,
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: JWT_SIGNER, useValue: jwtSigner },
        { provide: OAuthFindApplicationService, useValue: findApplication },
        { provide: OAuthCreateAccessTokenService, useValue: createAccessToken },
        { provide: OAuthCreateRefreshTokenService, useValue: createRefreshToken },
        { provide: OAuthCreateCredentialService, useValue: createCredential },
        { provide: OAuthDrizzleAuthorizationCodeRepository, useValue: authCodeRepo },
        { provide: OAuthDrizzleRefreshTokenRepository, useValue: refreshTokenRepo },
        { provide: OAuthDrizzleAccessTokenRepository, useValue: accessTokenRepo },
      ],
    }).compile();

    service = module.get(OAuthCreateTokenAuthorizationCodeService);
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Golden path
  // ────────────────────────────────────────────────────────────────────────────

  describe('public client (tokenEndpointAuthMethod NONE)', () => {
    const publicApplication = () =>
      buildApplication({
        secret: null,
        tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.NONE,
      });

    it('exchanges the code with the client_id alone and no secret', async () => {
      findApplication.main.mockResolvedValue(publicApplication());

      const result = await service.main(
        buildInput({ clientSecret: null, clientAuthMethod: 'none' }),
      );

      expect(result.access_token).toBe('access.jwt.token');
      expect(authCodeRepo.consumeCode).toHaveBeenCalledWith(AUTH_CODE_ID);
    });

    it('rejects a public client that presents Basic credentials without consuming the code', async () => {
      findApplication.main.mockResolvedValue(publicApplication());

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidClientError);
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
    });
  });

  describe('golden path', () => {
    it('returns the RFC 6749 §5.1 response shape on success', async () => {
      const result = await service.main(buildInput());

      expect(result).toEqual({
        access_token: 'access.jwt.token',
        token_type: 'Bearer',
        expires_in: expect.any(Number),
        refresh_token: expect.stringMatching(/^opaque-refresh/),
      });
      expect(result.expires_in).toBeGreaterThan(3500);
      expect(result.expires_in).toBeLessThanOrEqual(3600);
    });

    it('persists access token, refresh token, and credential with AUTHORIZATION_CODE grant', async () => {
      await service.main(buildInput());

      expect(createAccessToken.main).toHaveBeenCalledTimes(1);
      expect(createRefreshToken.main).toHaveBeenCalledTimes(1);
      expect(createCredential.main).toHaveBeenCalledWith(
        expect.objectContaining({
          grantType: OAuthCredentialGrantTypeEnum.AUTHORIZATION_CODE,
          accountId: ACCOUNT_ID,
        }),
      );
    });

    it('calls consumeCode atomically before issuing tokens', async () => {
      await service.main(buildInput());

      // consumeCode must be called before signAccess (atomic consume happens first)
      const consumeCallOrder = authCodeRepo.consumeCode.mock.invocationCallOrder[0];
      const signAccessCallOrder = jwtSigner.signAccess.mock.invocationCallOrder[0];
      expect(consumeCallOrder).toBeLessThan(signAccessCallOrder);
    });

    it('truncates ipAddress to 45 chars before persisting the credential', async () => {
      // OAuthCredential.ipAddress has maxLength 45. Once trust-proxy / X-Forwarded-For is
      // enabled, IPv6 + multiple hops can exceed that. The service must truncate defensively.
      const longIp = 'a'.repeat(60); // 60 chars > maxLength 45
      await service.main(buildInput({ ipAddress: longIp }));

      const [credentialPayload] = createCredential.main.mock.calls[0];
      expect(credentialPayload.ipAddress).toBe('a'.repeat(45));
    });

    it('persists null ipAddress as null (no truncation applied to null)', async () => {
      await service.main(buildInput({ ipAddress: null }));

      const [credentialPayload] = createCredential.main.mock.calls[0];
      expect(credentialPayload.ipAddress).toBeNull();
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Token storage and claims (design D2, D3)
  // ────────────────────────────────────────────────────────────────────────────

  describe('token storage and claims', () => {
    it('signs the JWT with the access row id as jti and the Basic application code as client', async () => {
      await service.main(buildInput());

      const accessRow = createAccessToken.main.mock.calls[0][0] as { id: string };
      expect(jwtSigner.signAccess).toHaveBeenCalledWith({
        sub: ACCOUNT_ID,
        jti: accessRow.id,
        clientId: APPLICATION_CODE,
      });
    });

    it('persists no access JWT value and no access name', async () => {
      await service.main(buildInput());

      const accessRow = createAccessToken.main.mock.calls[0][0] as Record<string, unknown>;
      expect(accessRow).not.toHaveProperty('token');
      expect(accessRow).not.toHaveProperty('name');
    });

    it('stores only the SHA-256 digest of the refresh token, bound to the exchanged code', async () => {
      await service.main(buildInput());

      const refreshRow = createRefreshToken.main.mock.calls[0][0] as Record<string, unknown>;
      expect(refreshRow.tokenHash).toBe(oAuthHashRefreshToken(REFRESH_VALUE));
      expect(refreshRow).not.toHaveProperty('token');
      expect(JSON.stringify(refreshRow)).not.toContain(REFRESH_VALUE);
      expect(refreshRow.authorizationCodeId).toBe(AUTH_CODE_ID);
      expect(refreshRow).not.toHaveProperty('familyId');
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // refreshPermissions flag
  // ────────────────────────────────────────────────────────────────────────────

  describe('refreshPermissions flag', () => {
    it('calls accountLoader.loadById with { refreshPermissions: true } at step 7', async () => {
      await service.main(buildInput());

      expect(accountLoader.loadById).toHaveBeenCalledWith(
        ACCOUNT_ID,
        expect.objectContaining({ refreshPermissions: true }),
      );
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // refreshTenants flag
  // ────────────────────────────────────────────────────────────────────────────

  describe('refreshTenants flag', () => {
    it('calls accountLoader.loadById with refreshTenants: true at step 7', async () => {
      await service.main(buildInput());

      expect(accountLoader.loadById).toHaveBeenCalledWith(ACCOUNT_ID, {
        refreshPermissions: true,
        refreshTenants: true,
      });
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // invalid_grant — code reuse (atomic update returns false: 0 rows affected)
  // ────────────────────────────────────────────────────────────────────────────

  describe('resource-bound code (RFC 8707)', () => {
    const MCP_URL = 'https://erp.example/mcp';

    it('signs aud with the code resource and records it as the access row audience', async () => {
      authCodeRepo.find.mockResolvedValue(buildAuthCode({ resource: MCP_URL }));

      await service.main(buildInput());

      const accessRow = createAccessToken.main.mock.calls[0][0] as { id: string };
      expect(jwtSigner.signAccess).toHaveBeenCalledWith({
        sub: ACCOUNT_ID,
        jti: accessRow.id,
        clientId: APPLICATION_CODE,
        audience: MCP_URL,
      });
      expect(createAccessToken.main).toHaveBeenCalledWith(
        expect.objectContaining({ audience: MCP_URL }),
      );
    });

    it('accepts a resource parameter equal to the code resource', async () => {
      authCodeRepo.find.mockResolvedValue(buildAuthCode({ resource: MCP_URL }));

      await service.main(buildInput({ resource: MCP_URL }));

      expect(jwtSigner.signAccess).toHaveBeenCalledWith(
        expect.objectContaining({ audience: MCP_URL }),
      );
    });

    it('refuses a different resource with invalid_target, consuming nothing', async () => {
      authCodeRepo.find.mockResolvedValue(buildAuthCode({ resource: MCP_URL }));

      await expect(
        service.main(buildInput({ resource: 'https://other.example/api' })),
      ).rejects.toBeInstanceOf(InvalidTargetError);
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(createAccessToken.main).not.toHaveBeenCalled();
    });

    it('refuses a resource parameter when the code carries none', async () => {
      authCodeRepo.find.mockResolvedValue(buildAuthCode({ resource: null }));

      await expect(service.main(buildInput({ resource: MCP_URL }))).rejects.toBeInstanceOf(
        InvalidTargetError,
      );
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
    });

    it('keeps aud = client_id and a null audience for a code with no resource', async () => {
      authCodeRepo.find.mockResolvedValue(buildAuthCode({ resource: null }));

      await service.main(buildInput());

      const [signed] = jwtSigner.signAccess.mock.calls[0];
      expect(signed.audience).toBeUndefined();
      expect(createAccessToken.main).toHaveBeenCalledWith(
        expect.objectContaining({ audience: null }),
      );
    });
  });

  describe('offline_access grants nothing', () => {
    // Everything an exchange issues, minus the per-call random ids and token values.
    const issuedGrant = () => {
      const { id: _a, ...accessRow } = createAccessToken.main.mock.calls[0][0] as Record<
        string,
        unknown
      >;
      const {
        id: _b,
        accessTokenId: _c,
        ...refreshRow
      } = createRefreshToken.main.mock.calls[0][0] as Record<string, unknown>;
      const {
        id: _e,
        accessTokenId: _f,
        refreshTokenId: _g,
        ...credentialRow
      } = createCredential.main.mock.calls[0][0] as Record<string, unknown>;
      const { jti: _h, ...signedAccess } = jwtSigner.signAccess.mock.calls[0][0] as Record<
        string,
        unknown
      >;
      return {
        signedAccess,
        accessRow,
        refreshRow,
        credentialRow,
        loaderArgs: accountLoader.loadById.mock.calls[0],
      };
    };

    it('issues the same tokens and permissions with and without scope offline_access', async () => {
      const without = await service.main(buildInput());
      const grantWithout = issuedGrant();

      vi.clearAllMocks();
      authCodeRepo.find.mockResolvedValue(buildAuthCode({ scopes: ['offline_access'] }));
      const withScope = await service.main(buildInput());
      const grantWith = issuedGrant();

      expect(without.refresh_token).toBeDefined();
      expect(withScope.refresh_token).toBeDefined();
      expect(Object.keys(withScope)).toEqual(Object.keys(without));
      expect(grantWith).toEqual(grantWithout);
    });
  });

  describe('invalid_grant — reused code', () => {
    it('throws InvalidGrantError when consumeCode returns false (code already used)', async () => {
      authCodeRepo.consumeCode.mockResolvedValue(false);

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // Code reuse revokes what the first exchange issued (RFC 6749 §4.1.2, BR-OAUTH-AUTHCODE-009)
  // ────────────────────────────────────────────────────────────────────────────

  describe('invalid_grant — code presented again after a successful exchange', () => {
    const usedCode = (overrides: Record<string, unknown> = {}) =>
      buildAuthCode({ isUsed: true, ...overrides });

    it('revokes by the code id, then the returned access token ids, and issues nothing', async () => {
      authCodeRepo.find.mockResolvedValue(usedCode());
      refreshTokenRepo.revokeByAuthorizationCode.mockResolvedValue(['acc-a', 'acc-b']);

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(refreshTokenRepo.revokeByAuthorizationCode).toHaveBeenCalledWith(AUTH_CODE_ID);
      expect(accessTokenRepo.revokeByIds).toHaveBeenCalledWith(['acc-a', 'acc-b']);
      expect(refreshTokenRepo.revokeByAuthorizationCode.mock.invocationCallOrder[0]).toBeLessThan(
        accessTokenRepo.revokeByIds.mock.invocationCallOrder[0],
      );
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(createAccessToken.main).not.toHaveBeenCalled();
      expect(createRefreshToken.main).not.toHaveBeenCalled();
      expect(createCredential.main).not.toHaveBeenCalled();
      expect(setIdentity).not.toHaveBeenCalled();
    });

    it('still revokes when the used code is also expired (reuse usually arrives after 60 s)', async () => {
      authCodeRepo.find.mockResolvedValue(
        usedCode({ expiresAt: new Date(Date.now() - 3_600_000).toISOString() }),
      );
      refreshTokenRepo.revokeByAuthorizationCode.mockResolvedValue(['acc-a']);

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(refreshTokenRepo.revokeByAuthorizationCode).toHaveBeenCalledWith(AUTH_CODE_ID);
      expect(accessTokenRepo.revokeByIds).toHaveBeenCalledWith(['acc-a']);
    });

    it.each([
      ['a wrong code_verifier', { codeVerifier: 'wrong-verifier-xxxxxxxxxxxxxxxxxxxxxxxxxxx' }, {}],
      ['a wrong redirect_uri', { redirectUri: 'https://evil.example.com/callback' }, {}],
      ['another client', {}, { clientId: 'cli-different-0000-0000-000000000000' }],
    ])(
      'revokes nothing when the presenter fails the binding checks: %s',
      async (_name, input, codeOverrides) => {
        // Whoever holds only the code (not the verifier or the client binding) must not be able
        // to kill the legitimate session.
        authCodeRepo.find.mockResolvedValue(usedCode(codeOverrides));

        await expect(service.main(buildInput(input))).rejects.toBeInstanceOf(InvalidGrantError);

        expect(refreshTokenRepo.revokeByAuthorizationCode).not.toHaveBeenCalled();
        expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
      },
    );

    it('revokes nothing when the code was not used and has expired', async () => {
      authCodeRepo.find.mockResolvedValue(
        buildAuthCode({ expiresAt: new Date(Date.now() - 1000).toISOString() }),
      );

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(refreshTokenRepo.revokeByAuthorizationCode).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
    });

    it('revokes nothing when this request loses the consume race (two tabs, not an attack)', async () => {
      authCodeRepo.consumeCode.mockResolvedValue(false);

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(authCodeRepo.consumeCode).toHaveBeenCalledWith(AUTH_CODE_ID);
      expect(refreshTokenRepo.revokeByAuthorizationCode).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
    });

    it('does not revoke on the success path', async () => {
      await service.main(buildInput());

      expect(refreshTokenRepo.revokeByAuthorizationCode).not.toHaveBeenCalled();
      expect(accessTokenRepo.revokeByIds).not.toHaveBeenCalled();
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // invalid_grant — code not found
  // ────────────────────────────────────────────────────────────────────────────

  describe('invalid_grant — code not found', () => {
    it('throws InvalidGrantError when the authorization code does not exist', async () => {
      authCodeRepo.find.mockResolvedValue(null);

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // invalid_grant — expired code
  // ────────────────────────────────────────────────────────────────────────────

  describe('invalid_grant — expired code', () => {
    it('throws InvalidGrantError when the code expiresAt is in the past', async () => {
      authCodeRepo.find.mockResolvedValue(
        buildAuthCode({ expiresAt: new Date(Date.now() - 1000).toISOString() }),
      );

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // invalid_grant — clientId mismatch
  // ────────────────────────────────────────────────────────────────────────────

  describe('invalid_grant — clientId mismatch', () => {
    it('throws InvalidGrantError when the code was issued for a different client', async () => {
      authCodeRepo.find.mockResolvedValue(
        buildAuthCode({ clientId: 'cli-different-0000-0000-000000000000' }),
      );

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // invalid_grant — redirect_uri mismatch
  // ────────────────────────────────────────────────────────────────────────────

  describe('invalid_grant — redirect_uri mismatch', () => {
    it('throws InvalidGrantError when redirect_uri does not exactly match the stored value', async () => {
      await expect(
        service.main(buildInput({ redirectUri: 'https://evil.example.com/callback' })),
      ).rejects.toBeInstanceOf(InvalidGrantError);

      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // invalid_grant — PKCE S256 mismatch (RFC 7636 §4.6: token endpoint returns invalid_grant)
  // ────────────────────────────────────────────────────────────────────────────

  describe('invalid_grant — PKCE S256 mismatch', () => {
    it('throws InvalidGrantError when code_verifier does not hash to code_challenge', async () => {
      await expect(
        service.main(buildInput({ codeVerifier: 'wrong-verifier-xxxxxxxxxxxxxxxxxxxxxxxxxxx' })),
      ).rejects.toBeInstanceOf(InvalidGrantError);

      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // invalid_grant — account load failure
  // ────────────────────────────────────────────────────────────────────────────

  describe('invalid_grant — account load failure', () => {
    it('throws InvalidGrantError when accountLoader returns null', async () => {
      accountLoader.loadById.mockResolvedValue(null);

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);
      expect(createAccessToken.main).not.toHaveBeenCalled();
      // The code IS burned before account load — consume precedes load in the happy path
      // and this test locks that the code is consumed even when account load fails.
      expect(authCodeRepo.consumeCode).toHaveBeenCalledTimes(1);
    });
  });

  // ────────────────────────────────────────────────────────────────────────────
  // invalid_grant — account deactivated after the code was issued
  // ────────────────────────────────────────────────────────────────────────────

  describe('invalid_grant — inactive account', () => {
    it('refuses to issue tokens and writes no rows for a code bound to an inactive account', async () => {
      accountLoader.loadById.mockResolvedValue({ id: ACCOUNT_ID, isActive: false });

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(InvalidGrantError);

      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(createAccessToken.main).not.toHaveBeenCalled();
      expect(createRefreshToken.main).not.toHaveBeenCalled();
      expect(createCredential.main).not.toHaveBeenCalled();
    });
  });

  describe('unauthorized_client — inactive client', () => {
    it('treats an inactive AUTHORIZATION_CODE client exactly like a missing one and consumes nothing', async () => {
      findApplication.main.mockResolvedValue(
        buildApplication({
          clients: [{ id: CLIENT_ID, grantType: 'AUTHORIZATION_CODE', isActive: false }],
        }),
      );

      await expect(service.main(buildInput())).rejects.toBeInstanceOf(UnauthorizedClientError);

      expect(authCodeRepo.consumeCode).not.toHaveBeenCalled();
      expect(jwtSigner.signAccess).not.toHaveBeenCalled();
      expect(createCredential.main).not.toHaveBeenCalled();
    });
  });

  describe('request-context actor (the token endpoint is public: no guard sets one)', () => {
    it('sets the code owner as ACCOUNT actor after PKCE and the single-use consume, BEFORE the account load that may write dPermissions', async () => {
      await service.main(buildInput());

      expect(setIdentity).toHaveBeenCalledTimes(1);
      expect(setIdentity).toHaveBeenCalledWith({
        actor: { kind: REQUEST_CONTEXT_ACTOR_KIND.ACCOUNT, id: ACCOUNT_ID },
        impersonatedBy: null,
        tenants: [],
      });
      const order = setIdentity.mock.invocationCallOrder[0];
      expect(order).toBeGreaterThan(authCodeRepo.consumeCode.mock.invocationCallOrder[0]);
      expect(order).toBeLessThan(accountLoader.loadById.mock.invocationCallOrder[0]);
    });

    it.each([
      ['unknown code', () => authCodeRepo.find.mockResolvedValue(null)],
      ['reused code', () => authCodeRepo.consumeCode.mockResolvedValue(false)],
    ])('never sets an actor when the grant fails: %s', async (_name, arrange) => {
      arrange();

      await expect(service.main(buildInput())).rejects.toThrow();

      expect(setIdentity).not.toHaveBeenCalled();
      expect(accountLoader.loadById).not.toHaveBeenCalled();
    });

    it('never sets an actor on a PKCE mismatch', async () => {
      await expect(
        service.main(buildInput({ codeVerifier: 'wrong-verifier-xxxxxxxxxxxxxxxxxxxxxxxxxxx' })),
      ).rejects.toThrow();

      expect(setIdentity).not.toHaveBeenCalled();
    });
  });
});
