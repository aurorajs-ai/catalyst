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
      expect(adapter.hasSessionCookie({ headers: { cookie } })).toBe(false);
      await expect(adapter.resolve({ headers: { cookie } })).resolves.toEqual({ kind: 'none' });
      expect(sessionService.resolve).not.toHaveBeenCalled();
    },
  );

  it('resolves the session of the cookie for the client of the request', async () => {
    sessionService.resolve.mockResolvedValue({ kind: 'unavailable' });

    const resolution = await adapter.resolve({
      headers: { cookie: `${COOKIE}=the-token`, 'user-agent': 'vitest' },
      ip: '10.0.0.1',
    });

    expect(resolution).toEqual({ kind: 'unavailable' });
    expect(sessionService.resolve).toHaveBeenCalledWith(
      'the-token',
      { ipAddress: '10.0.0.1', userAgent: 'vitest' },
      undefined,
    );
  });

  it('passes on the token that was refused', async () => {
    sessionService.resolve.mockResolvedValue({ kind: 'unavailable' });

    await adapter.resolve({ headers: { cookie: `${COOKIE}=the-token` } }, 'the-refused-token');

    expect(sessionService.resolve).toHaveBeenCalledWith(
      'the-token',
      expect.anything(),
      'the-refused-token',
    );
  });

  it('sees the session cookie without a read of the session', () => {
    expect(adapter.hasSessionCookie({ headers: { cookie: `${COOKIE}=the-token` } })).toBe(true);
    expect(sessionService.resolve).not.toHaveBeenCalled();
  });

  it.each([
    [
      true,
      `${COOKIE}=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; Secure; SameSite=Strict`,
    ],
    [false, null],
  ])(
    'gives the deletion of the cookie only when the resolution ended the session (%s)',
    async (endedNow, expiredCookie) => {
      sessionService.resolve.mockResolvedValue({ kind: 'ended', endedNow });

      await expect(
        adapter.resolve({ headers: { cookie: `${COOKIE}=the-token` } }),
      ).resolves.toEqual({ kind: 'ended', expiredCookie });
    },
  );
});
