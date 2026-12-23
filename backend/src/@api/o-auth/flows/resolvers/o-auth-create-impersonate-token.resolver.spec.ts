import type { OAuthCreateImpersonateTokenInput } from '@app/o-auth/flows/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { ForbiddenException } from '@nestjs/common';
import type { Mock } from 'vitest';
import { OAuthCreateImpersonateTokenResolver } from './o-auth-create-impersonate-token.resolver.js';

const TARGET_ID = '11111111-1111-4111-8111-111111111111';
const REQUESTER_ID = '22222222-2222-4222-8222-222222222222';

describe('OAuthCreateImpersonateTokenResolver', () => {
  let handler: { main: Mock };
  let resolver: OAuthCreateImpersonateTokenResolver;
  const currentAccount = {
    id: REQUESTER_ID,
    impersonatedBy: null,
    audience: 'HUB',
  } as AuthenticatedAccount;
  const context = {
    req: {
      ip: '127.0.0.1',
      headers: { authorization: 'Bearer the-operator', 'user-agent': 'jest/test' },
    } as never,
  };

  beforeEach(() => {
    handler = {
      main: vi.fn().mockResolvedValue({
        accessToken: 'header.payload.signature',
        tokenType: 'Bearer',
        expiresIn: 900,
      }),
    };
    resolver = new OAuthCreateImpersonateTokenResolver(handler as never);
  });

  it('refuses a request that no Authorization header authenticated, before the flow', async () => {
    const cookieContext = {
      req: { headers: { cookie: '__Host-Http-aurora-session-aurora=a-session' } } as never,
    };

    await expect(
      resolver.oAuthCreateImpersonateToken(
        currentAccount,
        { targetAccountId: TARGET_ID },
        cookieContext,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(handler.main).not.toHaveBeenCalled();
  });

  it('keeps the camelCase GraphQL members: accessToken, tokenType, expiresIn', async () => {
    const result = await resolver.oAuthCreateImpersonateToken(
      currentAccount,
      { targetAccountId: TARGET_ID },
      context,
    );

    expect(result).toEqual({
      accessToken: 'header.payload.signature',
      tokenType: 'Bearer',
      expiresIn: 900,
    });
  });

  it('hands the handler the authenticated principal, including its audience', async () => {
    await resolver.oAuthCreateImpersonateToken(
      currentAccount,
      { targetAccountId: TARGET_ID },
      context,
    );

    expect(handler.main).toHaveBeenCalledWith({
      targetAccountId: TARGET_ID,
      requesterAccountId: REQUESTER_ID,
      requesterImpersonatedBy: null,
      requesterAudience: 'HUB',
      ipAddress: '127.0.0.1',
      userAgent: 'jest/test',
    } satisfies OAuthCreateImpersonateTokenInput);
  });
});
