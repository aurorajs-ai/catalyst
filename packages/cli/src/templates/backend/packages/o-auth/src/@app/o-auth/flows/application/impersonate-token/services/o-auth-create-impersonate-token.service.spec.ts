import { OAuthCreateAccessTokenService } from '@app/o-auth/access-token';
import { OAuthCreateCredentialService } from '@app/o-auth/credential';
// Deep import (NOT the '@aurora/modules' barrel): the barrel transitively loads the
// authentication module's jwks-rsa/jose ESM chain, which ts-jest cannot parse.
import { ACCOUNT_LOADER, JWT_SIGNER } from '@aurora/modules/authentication/domain/ports';
import { Test, TestingModule } from '@nestjs/testing';
import { ImpersonationTargetNotFoundError } from '../../../domain/errors';
import type { OAuthCreateImpersonateTokenInput } from '../../../domain/flows.types';
import { OAuthCreateImpersonateTokenService } from './o-auth-create-impersonate-token.service';

const TARGET_ID = 'target-0000-0000-0000-000000000001';
const REQUESTER_ID = 'requester-000-0000-0000-00000000002';
const CLIENT_ID = 'client-1111-1111-1111-111111111111';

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
  ipAddress: '127.0.0.1',
  userAgent: 'jest/test',
  ...overrides,
});

describe('OAuthCreateImpersonateTokenService', () => {
  let service: OAuthCreateImpersonateTokenService;
  let accountLoader: { loadById: jest.Mock };
  let jwtSigner: { signAccess: jest.Mock };
  let createAccessToken: { main: jest.Mock };
  let createCredential: { main: jest.Mock };

  beforeEach(async () => {
    accountLoader = { loadById: jest.fn().mockResolvedValue(buildTargetAccount()) };
    jwtSigner = {
      signAccess: jest.fn().mockResolvedValue({
        token: 'header.payload.signature',
        expiresAt: new Date(Date.now() + 900_000),
      }),
    };
    createAccessToken = { main: jest.fn().mockResolvedValue(undefined) };
    createCredential = { main: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateImpersonateTokenService,
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: JWT_SIGNER, useValue: jwtSigner },
        { provide: OAuthCreateAccessTokenService, useValue: createAccessToken },
        { provide: OAuthCreateCredentialService, useValue: createCredential },
      ],
    }).compile();

    service = module.get(OAuthCreateImpersonateTokenService);
  });

  it('loads the target with { refreshPermissions: true }', async () => {
    await service.main(buildInput());

    expect(accountLoader.loadById).toHaveBeenCalledWith(TARGET_ID, { refreshPermissions: true });
  });

  it('signs ONE access token carrying act and relies on the signer for the impersonation TTL', async () => {
    await service.main(buildInput());

    expect(jwtSigner.signAccess).toHaveBeenCalledTimes(1);
    expect(jwtSigner.signAccess).toHaveBeenCalledWith({
      aci: TARGET_ID,
      act: { aci: REQUESTER_ID },
    });
  });

  it('persists an OAuthAccessToken row with the TARGET clientId', async () => {
    await service.main(buildInput());

    expect(createAccessToken.main).toHaveBeenCalledTimes(1);
    expect(createAccessToken.main).toHaveBeenCalledWith(
      expect.objectContaining({
        clientId: CLIENT_ID,
        accountId: TARGET_ID,
        token: 'header.payload.signature',
        isRevoked: false,
      }),
    );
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
        grantType: 'IMPERSONATION',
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
});
