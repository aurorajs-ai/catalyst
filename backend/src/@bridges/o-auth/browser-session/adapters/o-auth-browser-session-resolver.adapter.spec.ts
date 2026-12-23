import { OAuthBrowserSessionService } from '@app/o-auth/flows/index.js';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { OAuthBrowserSessionResolverAdapter } from './o-auth-browser-session-resolver.adapter.js';

const COOKIE = '__Host-Http-aurora-session-aurora';

describe('OAuthBrowserSessionResolverAdapter', () => {
  let adapter: OAuthBrowserSessionResolverAdapter;
  const sessionService = { resolve: vi.fn() };

  beforeEach(async () => {
    sessionService.resolve.mockReset();
    const module = await Test.createTestingModule({
      providers: [
        OAuthBrowserSessionResolverAdapter,
        { provide: OAuthBrowserSessionService, useValue: sessionService },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, fallback?: string) =>
              key === 'OAUTH_APPLICATION_CODE' ? 'aurora' : fallback,
          },
        },
      ],
    }).compile();

    adapter = module.get(OAuthBrowserSessionResolverAdapter);
  });

  it.each([undefined, 'hub_session=abc'])(
    'gives no session for the cookie header %j',
    async (cookie) => {
      await expect(adapter.resolve({ headers: { cookie } })).resolves.toEqual({ kind: 'none' });
      expect(sessionService.resolve).not.toHaveBeenCalled();
    },
  );

  it('resolves the session of the cookie for the client of the request', async () => {
    sessionService.resolve.mockResolvedValue({ kind: 'ended' });

    const resolution = await adapter.resolve({
      headers: { cookie: `${COOKIE}=the-token`, 'user-agent': 'vitest' },
      ip: '10.0.0.1',
    });

    expect(resolution).toEqual({ kind: 'ended' });
    expect(sessionService.resolve).toHaveBeenCalledWith('the-token', {
      ipAddress: '10.0.0.1',
      userAgent: 'vitest',
    });
  });
});
