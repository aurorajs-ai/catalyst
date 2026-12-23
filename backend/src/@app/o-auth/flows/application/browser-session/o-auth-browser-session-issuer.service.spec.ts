import { Logger } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { InvalidClientError, InvalidGrantError } from '../../domain/errors/index.js';
import { OAuthBrowserSessionIssuerService } from './o-auth-browser-session-issuer.service.js';

const CLIENT = { ipAddress: '10.0.0.1', userAgent: 'vitest' };
const SECRET = 'the-application-secret';
const BASIC = `Basic ${Buffer.from(`aurora:${SECRET}`).toString('base64')}`;
const PAIR = {
  access_token: 'new-access',
  token_type: 'Bearer',
  expires_in: 300,
  refresh_token: 'new-refresh',
};
const GRANTED = {
  kind: 'granted',
  accessToken: 'new-access',
  refreshToken: 'new-refresh',
  expiresIn: 300,
};

describe('OAuthBrowserSessionIssuerService', () => {
  const httpService = { post: vi.fn() };
  const createTokenHandler = { main: vi.fn() };
  const revokeTokenHandler = { main: vi.fn() };
  let logged: string[];

  const issuerIn = (strategy: string) => {
    const env: Record<string, string> = {
      OAUTH_STRATEGY: strategy,
      OAUTH_APPLICATION_CODE: 'aurora',
      OAUTH_APPLICATION_SECRET: SECRET,
      OAUTH_HUB_SERVER_URL: 'https://hub.test',
    };
    const config = { get: (key: string, fallback?: string) => env[key] ?? fallback };

    return new OAuthBrowserSessionIssuerService(
      config as any,
      httpService as any,
      createTokenHandler as any,
      revokeTokenHandler as any,
    );
  };

  /** An Axios error as the library builds it: the request headers, secret included, travel on it. */
  const axiosError = (status?: number, error?: string) =>
    Object.assign(new Error('Request failed'), {
      config: { headers: { Authorization: BASIC }, data: 'refresh_token=old-refresh' },
      response: status ? { status, data: { error } } : undefined,
    });

  beforeEach(() => {
    httpService.post.mockReset();
    createTokenHandler.main.mockReset();
    revokeTokenHandler.main.mockReset();
    logged = [];
    for (const level of ['log', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(Logger.prototype, level).mockImplementation((...args: unknown[]) => {
        logged.push(JSON.stringify(args));
      });
    }
  });

  afterEach(() => {
    const output = logged.join('\n');
    for (const secret of [SECRET, BASIC, 'old-refresh', 'new-refresh', 'new-access']) {
      expect(output).not.toContain(secret);
    }
  });

  describe('local-provider', () => {
    it('runs the refresh grant in process with the application secret and Basic', async () => {
      createTokenHandler.main.mockResolvedValue(PAIR);

      await expect(issuerIn('local-provider').refresh('old-refresh', CLIENT)).resolves.toEqual(
        GRANTED,
      );
      expect(createTokenHandler.main).toHaveBeenCalledWith({
        grantType: 'REFRESH_TOKEN',
        clientId: 'aurora',
        clientSecret: SECRET,
        clientAuthMethod: 'basic',
        refreshToken: 'old-refresh',
        ...CLIENT,
      });
      expect(httpService.post).not.toHaveBeenCalled();
    });

    it.each([
      ['invalid_grant', new InvalidGrantError(), 'refused'],
      ['invalid_client', new InvalidClientError(), 'unavailable'],
      ['a database failure', new Error('connection refused'), 'unavailable'],
    ])('maps %s', async (_name, error, kind) => {
      createTokenHandler.main.mockRejectedValue(error);

      await expect(issuerIn('local-provider').refresh('old-refresh', CLIENT)).resolves.toEqual({
        kind,
      });
    });

    it('revokes in process', async () => {
      await issuerIn('local-provider').revoke('old-refresh');

      expect(revokeTokenHandler.main).toHaveBeenCalledWith({
        clientId: 'aurora',
        clientSecret: SECRET,
        clientAuthMethod: 'basic',
        token: 'old-refresh',
        tokenTypeHint: 'refresh_token',
      });
      expect(httpService.post).not.toHaveBeenCalled();
    });

    it('does not fail when the revocation fails', async () => {
      revokeTokenHandler.main.mockRejectedValue(new Error('connection refused'));

      await expect(issuerIn('local-provider').revoke('old-refresh')).resolves.toBeUndefined();
    });
  });

  describe('aurora-hub', () => {
    const requestOptions = {
      headers: { Authorization: BASIC, 'Content-Type': 'application/x-www-form-urlencoded' },
      signal: expect.any(AbortSignal),
    };

    it('posts the form of the refresh grant to the hub with Basic and a timeout', async () => {
      const timeout = vi.spyOn(AbortSignal, 'timeout');
      httpService.post.mockReturnValue(of({ data: PAIR }));

      await expect(issuerIn('aurora-hub').refresh('old-refresh', CLIENT)).resolves.toEqual(GRANTED);
      expect(httpService.post).toHaveBeenCalledWith(
        'https://hub.test/api/o-auth/token',
        'grant_type=refresh_token&refresh_token=old-refresh',
        requestOptions,
      );
      // Shorter than the 10 s lease, or a second request would start a grant beside this one.
      expect(timeout.mock.calls[0][0]).toBeLessThan(10_000);
      expect(createTokenHandler.main).not.toHaveBeenCalled();
    });

    it.each([
      ['invalid_grant', axiosError(400, 'invalid_grant'), 'refused'],
      ['invalid_client', axiosError(401, 'invalid_client'), 'unavailable'],
      ['a 429', axiosError(429), 'unavailable'],
      ['a 5xx', axiosError(502), 'unavailable'],
      ['a network failure or a timeout', axiosError(), 'unavailable'],
    ])('maps %s', async (_name, error, kind) => {
      httpService.post.mockReturnValue(throwError(() => error));

      await expect(issuerIn('aurora-hub').refresh('old-refresh', CLIENT)).resolves.toEqual({
        kind,
      });
    });

    it('treats an answer without the pair as a failure', async () => {
      httpService.post.mockReturnValue(of({ data: '<html>maintenance</html>' }));

      await expect(issuerIn('aurora-hub').refresh('old-refresh', CLIENT)).resolves.toEqual({
        kind: 'unavailable',
      });
    });

    it('revokes at the hub', async () => {
      httpService.post.mockReturnValue(of({ data: {} }));

      await issuerIn('aurora-hub').revoke('old-refresh');

      expect(httpService.post).toHaveBeenCalledWith(
        'https://hub.test/api/o-auth/revoke',
        'token=old-refresh&token_type_hint=refresh_token',
        requestOptions,
      );
      expect(revokeTokenHandler.main).not.toHaveBeenCalled();
    });

    it('does not fail when the hub refuses or does not answer the revocation', async () => {
      httpService.post.mockReturnValue(throwError(() => axiosError(503)));

      await expect(issuerIn('aurora-hub').revoke('old-refresh')).resolves.toBeUndefined();
    });
  });
});
