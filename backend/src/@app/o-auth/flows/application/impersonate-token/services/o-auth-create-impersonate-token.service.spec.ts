import { OAuthCredentialGrantTypeEnum } from '@api/graphql.js';
import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token/index.js';
import { OAuthCreateCredentialService } from '@app/o-auth/credential/index.js';
import type { Mock } from 'vitest';
// Sub-barrel imports, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/errors` and
// `domain/ports` are both zero-side-effect (plain error classes; interfaces + Symbol tokens).
import { TokenIssuanceDisabledError } from '@aurora/modules/authentication/domain/errors/index.js';
import { ACCOUNT_LOADER, JWT_SIGNER } from '@aurora/modules/authentication/domain/ports/index.js';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import {
  ImpersonationAudienceRefusedError,
  ImpersonationTargetNoClientError,
  ImpersonationTargetNotFoundError,
  ImpersonationUnavailableError,
} from '../../../domain/errors/index.js';
import type { OAuthCreateImpersonateTokenInput } from '../../../domain/flows.types.js';
import { OAuthCreateImpersonateTokenService } from './o-auth-create-impersonate-token.service.js';

const TARGET_ID = 'target-0000-0000-0000-000000000001';
const REQUESTER_ID = 'requester-000-0000-0000-00000000002';
const CLIENT_ID = 'client-1111-1111-1111-111111111111';
const AUDIENCE = 'HUB';
const MCP_URL = 'https://erp.example/mcp';

const buildTargetAccount = (overrides: Record<string, unknown> = {}) => ({
  id: TARGET_ID,
  clientId: CLIENT_ID,
  isActive: true,
  dPermissions: { all: [] as string[] },
  impersonatedBy: null,
  ...overrides,
});

const buildInput = (
  overrides: Partial<OAuthCreateImpersonateTokenInput> = {},
): OAuthCreateImpersonateTokenInput => ({
  targetAccountId: TARGET_ID,
  requesterAccountId: REQUESTER_ID,
  requesterImpersonatedBy: null,
  requesterAudience: AUDIENCE,
  ipAddress: '127.0.0.1',
  userAgent: 'jest/test',
  ...overrides,
});

describe('OAuthCreateImpersonateTokenService', () => {
  let service: OAuthCreateImpersonateTokenService;
  let accountLoader: { loadById: Mock };
  let jwtSigner: { signAccess: Mock };
  let createAccessToken: { main: Mock };
  let createCredential: { main: Mock };

  beforeEach(async () => {
    accountLoader = { loadById: vi.fn().mockResolvedValue(buildTargetAccount()) };
    jwtSigner = {
      signAccess: vi.fn().mockResolvedValue({
        token: 'header.payload.signature',
        expiresAt: new Date(Date.now() + 900_000),
      }),
    };
    createAccessToken = { main: vi.fn().mockResolvedValue(undefined) };
    createCredential = { main: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateImpersonateTokenService,
        {
          provide: ConfigService,
          useValue: { get: (key: string) => (key === 'MCP_RESOURCE_URL' ? MCP_URL : undefined) },
        },
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: JWT_SIGNER, useValue: jwtSigner },
        { provide: OAuthCreateAccessTokenService, useValue: createAccessToken },
        { provide: OAuthCreateCredentialService, useValue: createCredential },
      ],
    }).compile();

    service = module.get(OAuthCreateImpersonateTokenService);
  });

  // In `afterEach`, not inline in the one test that spies on it: a failing assertion inside that
  // test would throw before reaching an inline `mockRestore()`, leaking the global
  // `Logger.prototype.error` no-op into every test that runs afterwards.
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('refuses a requester whose token was issued to the MCP resource, before signing anything', async () => {
    await expect(service.main(buildInput({ requesterAudience: MCP_URL }))).rejects.toBeInstanceOf(
      ImpersonationAudienceRefusedError,
    );

    expect(jwtSigner.signAccess).not.toHaveBeenCalled();
    expect(createAccessToken.main).not.toHaveBeenCalled();
    expect(createCredential.main).not.toHaveBeenCalled();
  });

  it('still issues for a requester of any other audience', async () => {
    await expect(service.main(buildInput({ requesterAudience: 'HUB' }))).resolves.toMatchObject({
      tokenType: 'Bearer',
    });
  });

  it('loads the target with { refreshPermissions: true }', async () => {
    await service.main(buildInput());

    expect(accountLoader.loadById).toHaveBeenCalledWith(
      TARGET_ID,
      expect.objectContaining({ refreshPermissions: true }),
    );
  });

  it('loads the target with refreshTenants: true, same door as the three grants', async () => {
    await service.main(buildInput());

    expect(accountLoader.loadById).toHaveBeenCalledWith(TARGET_ID, {
      refreshPermissions: true,
      refreshTenants: true,
    });
  });

  it('signs ONE access token carrying act and the operator audience, and relies on the signer for the impersonation TTL', async () => {
    await service.main(buildInput());

    expect(jwtSigner.signAccess).toHaveBeenCalledTimes(1);
    expect(jwtSigner.signAccess).toHaveBeenCalledWith({
      sub: TARGET_ID,
      jti: expect.any(String),
      clientId: AUDIENCE,
      act: { sub: REQUESTER_ID },
    });
  });

  it('inherits the operator audience: an impersonation has no client authentication of its own', async () => {
    await service.main(buildInput({ requesterAudience: 'SATELLITE' }));

    expect(jwtSigner.signAccess).toHaveBeenCalledWith(
      expect.objectContaining({ clientId: 'SATELLITE' }),
    );
  });

  it('persists an OAuthAccessToken row with the TARGET clientId and the signed jti as its id', async () => {
    await service.main(buildInput());

    expect(createAccessToken.main).toHaveBeenCalledTimes(1);
    const signed = jwtSigner.signAccess.mock.calls[0][0] as { jti: string };
    expect(createAccessToken.main).toHaveBeenCalledWith(
      expect.objectContaining({
        id: signed.jti,
        clientId: CLIENT_ID,
        accountId: TARGET_ID,
        isRevoked: false,
      }),
    );
  });

  it('persists no access JWT value and no name on the row', async () => {
    await service.main(buildInput());

    const row = createAccessToken.main.mock.calls[0][0] as Record<string, unknown>;
    expect(row).not.toHaveProperty('token');
    expect(row).not.toHaveProperty('name');
    expect(JSON.stringify(row)).not.toContain('header.payload.signature');
  });

  it('links the audit row to the access row it created', async () => {
    await service.main(buildInput());

    const row = createAccessToken.main.mock.calls[0][0] as { id: string };
    expect(createCredential.main).toHaveBeenCalledWith(
      expect.objectContaining({ accessTokenId: row.id }),
    );
  });

  it('refuses when the requester principal carries no audience (it did not come from a token)', async () => {
    await expect(service.main(buildInput({ requesterAudience: null }))).rejects.toBeInstanceOf(
      ImpersonationUnavailableError,
    );
    expect(jwtSigner.signAccess).not.toHaveBeenCalled();
    expect(createAccessToken.main).not.toHaveBeenCalled();
  });

  it('persists NO refresh token — no refresh-token service is even injected', async () => {
    // The class under test has no dependency on OAuthCreateRefreshTokenService at all —
    // this test documents that guarantee at the call-site level: only ONE persistence call
    // happens for the token itself.
    await service.main(buildInput());

    expect(createAccessToken.main).toHaveBeenCalledTimes(1);
  });

  it('persists exactly one OAuthCredential row: grantType IMPERSONATION, target as accountId, requester as impersonatorAccountId, null refreshTokenId', async () => {
    await service.main(buildInput());

    expect(createCredential.main).toHaveBeenCalledTimes(1);
    expect(createCredential.main).toHaveBeenCalledWith(
      expect.objectContaining({
        grantType: OAuthCredentialGrantTypeEnum.IMPERSONATION,
        accountId: TARGET_ID,
        impersonatorAccountId: REQUESTER_ID,
        refreshTokenId: null,
        ipAddress: '127.0.0.1',
        userAgent: 'jest/test',
      }),
    );
  });

  it('truncates userAgent longer than 255 chars on the credential row', async () => {
    const longUA = 'a'.repeat(300);
    await service.main(buildInput({ userAgent: longUA }));

    const credentialPayload = createCredential.main.mock.calls[0][0] as { userAgent: string };
    expect(credentialPayload.userAgent).toHaveLength(255);
  });

  it('F11 — truncates ipAddress longer than 45 chars on the credential row (symmetric with userAgent)', async () => {
    const longIp = '1'.repeat(60);
    await service.main(buildInput({ ipAddress: longIp }));

    const credentialPayload = createCredential.main.mock.calls[0][0] as { ipAddress: string };
    expect(credentialPayload.ipAddress).toHaveLength(45);
  });

  it('returns { accessToken, tokenType, expiresIn } — no refreshToken field at all', async () => {
    const result = await service.main(buildInput());

    expect(result).toEqual({
      accessToken: 'header.payload.signature',
      tokenType: 'Bearer',
      expiresIn: expect.any(Number),
    });
    expect(result).not.toHaveProperty('refreshToken');
    expect(result).not.toHaveProperty('refresh_token');
    expect(result.expiresIn).toBeGreaterThan(0);
    expect(result.expiresIn).toBeLessThanOrEqual(900);
  });

  it('throws ImpersonationTargetNotFoundError if the target vanished between the handler check and this load (race condition)', async () => {
    accountLoader.loadById.mockResolvedValue(null);

    await expect(service.main(buildInput())).rejects.toBeInstanceOf(
      ImpersonationTargetNotFoundError,
    );
    expect(createAccessToken.main).not.toHaveBeenCalled();
    expect(createCredential.main).not.toHaveBeenCalled();
  });

  // S3 fix (judgment day, round 1): the handler already checks isActive/clientId, but this
  // defensive re-load only checked `!target` — a target deactivated, or whose clientId went
  // null, between the handler's veto and THIS load would still get signed a token (isActive
  // race) or hit a NOT NULL insert failure surfaced as a raw 500 (clientId race) instead of the
  // documented typed refusal. Both races must re-check exactly what the handler checks.
  it('S3 — throws ImpersonationTargetNotFoundError if the target became inactive between the handler check and this load (race condition)', async () => {
    accountLoader.loadById.mockResolvedValue(buildTargetAccount({ isActive: false }));

    await expect(service.main(buildInput())).rejects.toBeInstanceOf(
      ImpersonationTargetNotFoundError,
    );
    expect(createAccessToken.main).not.toHaveBeenCalled();
    expect(createCredential.main).not.toHaveBeenCalled();
  });

  it("S3 — throws ImpersonationTargetNoClientError if the target's clientId became null between the handler check and this load (race condition)", async () => {
    accountLoader.loadById.mockResolvedValue(buildTargetAccount({ clientId: null }));

    await expect(service.main(buildInput())).rejects.toBeInstanceOf(
      ImpersonationTargetNoClientError,
    );
    expect(createAccessToken.main).not.toHaveBeenCalled();
    expect(createCredential.main).not.toHaveBeenCalled();
  });

  // C3 fix (judgment day, round 1): outside local-provider mode `JwtSignerAdapter.signAccess`
  // refuses because token issuance is disabled for the active mode. That refusal — and ONLY that
  // one — is the "mode limitation" the ImpersonationUnavailableError message describes, so the
  // signer marks it with a typed `TokenIssuanceDisabledError` the service can recognize.
  it('C3 — throws ImpersonationUnavailableError when token issuance is disabled for the active mode', async () => {
    jwtSigner.signAccess.mockRejectedValue(new TokenIssuanceDisabledError('aurora-hub'));

    await expect(service.main(buildInput())).rejects.toBeInstanceOf(ImpersonationUnavailableError);
    expect(createAccessToken.main).not.toHaveBeenCalled();
    expect(createCredential.main).not.toHaveBeenCalled();
  });

  // C12 fix (judgment day, round 2): the blanket `catch { throw new ImpersonationUnavailableError() }`
  // reported a genuine signing failure (unreadable/invalid private key, a jose defect) as the mode
  // limitation and logged it nowhere — a misleading 503 with the original cause discarded.
  it('C12 — re-throws a genuine signing failure instead of disguising it as the mode limitation, and logs it', async () => {
    const cause = new Error('error:0909006C:PEM routines:get_name:no start line');
    jwtSigner.signAccess.mockRejectedValue(cause);
    const logError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    // Non-tautological: with the blanket catch this rejects with ImpersonationUnavailableError
    // ("Impersonation is not available with the current authentication mode"), which is a lie —
    // the mode is fine, the key material is broken — and nothing is written to the log.
    await expect(service.main(buildInput())).rejects.toBe(cause);
    expect(logError).toHaveBeenCalledTimes(1);
    expect(createAccessToken.main).not.toHaveBeenCalled();
    expect(createCredential.main).not.toHaveBeenCalled();
  });
});
