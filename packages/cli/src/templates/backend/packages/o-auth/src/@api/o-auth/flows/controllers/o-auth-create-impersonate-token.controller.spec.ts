import type { OAuthCreateImpersonateTokenInput } from '@app/o-auth/flows/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import type { Request } from 'express';
import type { Mock } from 'vitest';
import { OAuthCreateImpersonateTokenController } from './o-auth-create-impersonate-token.controller.js';

const TARGET_ID = 'target-0000-0000-0000-000000000001';
const REQUESTER_ID = 'requester-000-0000-0000-00000000002';

const buildCurrentAccount = (overrides: Partial<AuthenticatedAccount> = {}) =>
  ({
    id: REQUESTER_ID,
    impersonatedBy: null,
    audience: 'HUB',
    ...overrides,
  }) as AuthenticatedAccount;

describe('OAuthCreateImpersonateTokenController', () => {
  let handler: { main: Mock };
  let controller: OAuthCreateImpersonateTokenController;

  beforeEach(() => {
    handler = {
      main: vi.fn().mockResolvedValue({
        accessToken: 'header.payload.signature',
        tokenType: 'Bearer',
        expiresIn: 900,
      }),
    };
    controller = new OAuthCreateImpersonateTokenController(handler as never);
  });

  it('answers with exactly the RFC 6749 §5.1 members: access_token, token_type, expires_in', async () => {
    const result = await controller.main(buildCurrentAccount(), TARGET_ID, 'jest/test', {
      ip: '127.0.0.1',
    } as Request);

    expect(result).toEqual({
      access_token: 'header.payload.signature',
      token_type: 'Bearer',
      expires_in: 900,
    });
    expect(Object.keys(result).sort()).toEqual(['access_token', 'expires_in', 'token_type']);
  });

  it('hands the handler the authenticated principal, never a client-supplied requester', async () => {
    await controller.main(
      buildCurrentAccount({ impersonatedBy: 'someone', audience: 'SATELLITE' }),
      TARGET_ID,
      'jest/test',
      { ip: '127.0.0.1' } as Request,
    );

    expect(handler.main).toHaveBeenCalledTimes(1);
    expect(handler.main).toHaveBeenCalledWith({
      targetAccountId: TARGET_ID,
      requesterAccountId: REQUESTER_ID,
      requesterImpersonatedBy: 'someone',
      requesterAudience: 'SATELLITE',
      ipAddress: '127.0.0.1',
      userAgent: 'jest/test',
    } satisfies OAuthCreateImpersonateTokenInput);
  });
});
