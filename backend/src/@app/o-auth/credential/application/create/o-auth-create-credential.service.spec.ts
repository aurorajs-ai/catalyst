// Compile-time guarantee (design D9): the credential write payload is typed with
// OAuthCreateCredentialInput, so grantType is bound to OAuthCredentialGrantTypeEnum and a
// misspelled value (e.g. 'IMPERSONATON') fails the BUILD, not a runtime assertion. A runtime
// check cannot distinguish the typed version from the untyped `any` one — the enum member's
// runtime value IS the same string the writer specs already assert — so the genuine red→green
// proof here is the `@ts-expect-error` directive itself: red while `payload: any` raises no
// error (TS2578, unused directive), green once the payload is typed.
import { OAuthCredentialGrantTypeEnum } from '@api/graphql.js';
import { OAuthDrizzleCredentialRepository } from '@app/o-auth/credential/index.js';
import { Test } from '@nestjs/testing';
import type { MockedFunction } from 'vitest';
import { OAuthCreateCredentialService } from './o-auth-create-credential.service.js';

describe('OAuthCreateCredentialService — typed write contract (grantType compile-time)', () => {
  let service: OAuthCreateCredentialService;
  let repositoryStub: { create: MockedFunction<any> };

  beforeEach(async () => {
    repositoryStub = { create: vi.fn().mockResolvedValue(undefined) };

    const moduleRef = await Test.createTestingModule({
      providers: [
        OAuthCreateCredentialService,
        { provide: OAuthDrizzleCredentialRepository, useValue: repositoryStub },
      ],
    }).compile();

    service = moduleRef.get(OAuthCreateCredentialService);
    vi.clearAllMocks();
  });

  it('forwards the payload to the repository unchanged', async () => {
    const payload = {
      id: 'uuid-1',
      grantType: OAuthCredentialGrantTypeEnum.PASSWORD,
      accountId: 'account-uuid-1',
      accessTokenId: 'access-token-uuid-1',
      refreshTokenId: 'refresh-token-uuid-1',
      ipAddress: '203.0.113.5',
      userAgent: 'test-agent',
    };

    await service.main(payload);

    expect(repositoryStub.create).toHaveBeenCalledTimes(1);
    expect(repositoryStub.create).toHaveBeenCalledWith(payload, expect.any(Object));
  });

  it('rejects an out-of-enum grantType at compile time', async () => {
    await service.main({
      id: 'uuid-2',
      // @ts-expect-error — 'IMPERSONATON' is not a member of OAuthCredentialGrantTypeEnum.
      // Pins main()'s parameter type as OAuthCreateCredentialInput: if it ever widens back to
      // `any`, this directive becomes unused. Compile-time only — Vitest's esbuild transform does
      // not type-check spec files, so this is enforced by `pnpm --filter aurora-back build`
      // (which excludes *.spec.ts) only indirectly, through the production type it pins; an
      // unused-directive regression here is caught by editor/CI type-checking, not by this test run.
      grantType: 'IMPERSONATON',
      accountId: 'account-uuid-2',
    });
  });
});
