import {
  OAuthCompleteBrowserLoginHandler,
  OAuthEndBrowserSessionHandler,
  OAuthGetBrowserSessionStateHandler,
  OAuthStartBrowserLoginHandler,
  OAuthStartBrowserLogoutHandler,
  OAuthStopBrowserImpersonationHandler,
} from '@app/o-auth/flows/index.js';
import {
  BROWSER_SESSION_RESOLVER,
  extractAccessToken,
} from '@aurora/modules/authentication/index.js';
import { HttpService } from '@nestjs/axios';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { AxiosError } from 'axios';
import type { Request } from 'express';
import { of, throwError } from 'rxjs';

import { OAuthBrowserSessionController } from './o-auth-browser-session.controller.js';

// The real extractor, observable: the token of a cookie session is stored by the guard, not here.
vi.mock('@aurora/modules/authentication/index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@aurora/modules/authentication/index.js')>();
  return { ...actual, extractAccessToken: vi.fn(actual.extractAccessToken) };
});

/**
 * Builds a minimal AxiosError-like object that resembles what Axios throws when the hub
 * returns a non-2xx response. The `config.headers.Authorization` field holds the encoded
 * Basic secret — the fix must ensure this never leaks through to NestJS error responses.
 */
function makeAxiosError(status: number, errorBody: Record<string, string>): AxiosError {
  const sensitiveConfig = {
    headers: { Authorization: 'Basic dGVzdC1zZWNyZXQ6dGVzdC1zZWNyZXQ=' },
  };
  const error = new Error('Request failed') as AxiosError;
  error.isAxiosError = true;
  // Cast through unknown to avoid fighting Axios's InternalAxiosRequestConfig internal types.
  error.config = sensitiveConfig as unknown as AxiosError['config'];
  error.response = {
    status,
    data: errorBody,
    statusText: String(status),
    headers: {},
    config: sensitiveConfig as unknown as AxiosError['config'],
  } as AxiosError['response'];
  return error;
}

/**
 * Unit tests of what the controller itself still does: `/auth/refresh` and `/auth/me`. The
 * session endpoints are tested over HTTP in `o-auth-browser-session.endpoints.spec.ts`.
 */
describe('OAuthBrowserSessionController', () => {
  let controller: OAuthBrowserSessionController;

  const mockConfigService = {
    get: vi.fn((key: string, defaultValue?: string) => {
      const config: Record<string, string> = {
        OAUTH_HUB_SERVER_URL: 'http://hub:8080',
        // OAUTH_APPLICATION_CODE holds the application CODE (e.g. 'aurora'), not a UUID.
        // See design.md D2 and o-auth-browser-session.controller.ts comment.
        OAUTH_APPLICATION_CODE: 'aurora',
        OAUTH_APPLICATION_SECRET: 'test-secret',
        OAUTH_REDIRECT_URI: 'http://localhost:4201/callback',
        APP_FRONTEND_URL: 'http://localhost:4201',
      };
      return config[key] ?? defaultValue ?? '';
    }),
  };

  const mockHttpService = {
    post: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        OAuthBrowserSessionController,
        { provide: ConfigService, useValue: mockConfigService },
        { provide: HttpService, useValue: mockHttpService },
        { provide: BROWSER_SESSION_RESOLVER, useValue: {} },
        { provide: OAuthStartBrowserLoginHandler, useValue: {} },
        { provide: OAuthCompleteBrowserLoginHandler, useValue: {} },
        { provide: OAuthGetBrowserSessionStateHandler, useValue: {} },
        { provide: OAuthEndBrowserSessionHandler, useValue: {} },
        { provide: OAuthStartBrowserLogoutHandler, useValue: {} },
        { provide: OAuthStopBrowserImpersonationHandler, useValue: {} },
      ],
    }).compile();

    controller = moduleRef.get(OAuthBrowserSessionController);
  });

  // ---------------------------------------------------------------------------
  // Task 4.3 — POST /auth/refresh (refreshToken)
  // ---------------------------------------------------------------------------
  describe('refreshToken', () => {
    const hubRefreshResponse = {
      data: {
        access_token: 'at-new',
        token_type: 'Bearer',
        expires_in: 3600,
        refresh_token: 'rt-new',
      },
    };

    beforeEach(() => {
      mockHttpService.post.mockReturnValue(of(hubRefreshResponse));
    });

    it('posts to {hub}/api/o-auth/token (NOT /credentials)', async () => {
      await controller.refreshToken({ refreshToken: 'my-refresh-token' });

      const postedUrl = mockHttpService.post.mock.calls[0][0] as string;
      expect(postedUrl).toBe('http://hub:8080/api/o-auth/token');
      expect(postedUrl).not.toContain('credentials');
    });

    it('sends form-urlencoded with grant_type=refresh_token and refresh_token param', async () => {
      await controller.refreshToken({ refreshToken: 'my-refresh-token' });

      const rawBody = mockHttpService.post.mock.calls[0][1] as string;
      const params = new URLSearchParams(rawBody);

      expect(params.get('grant_type')).toBe('refresh_token');
      expect(params.get('refresh_token')).toBe('my-refresh-token');
    });

    it('sends Authorization: Basic header', async () => {
      await controller.refreshToken({ refreshToken: 'my-refresh-token' });

      const config = mockHttpService.post.mock.calls[0][2] as Record<string, unknown>;
      const authHeader = (config['headers'] as Record<string, string>)['Authorization'];

      expect(authHeader).toMatch(/^Basic /);
    });

    it('maps hub response to { accessToken, refreshToken } for the frontend', async () => {
      const result = await controller.refreshToken({ refreshToken: 'my-refresh-token' });

      expect(result).toEqual({ accessToken: 'at-new', refreshToken: 'rt-new' });
    });

    // -------------------------------------------------------------------------
    // Fix #2 — hub error mapping (refreshToken)
    // -------------------------------------------------------------------------

    it('throws a clean HttpException (not a raw AxiosError / 500) when hub returns 400 invalid_grant on refresh', async () => {
      mockHttpService.post.mockReturnValue(
        throwError(() => makeAxiosError(400, { error: 'invalid_grant' })),
      );

      await expect(
        controller.refreshToken({ refreshToken: 'expired-token' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('throws UnauthorizedException when hub returns 401 invalid_client on refresh', async () => {
      mockHttpService.post.mockReturnValue(
        throwError(() => makeAxiosError(401, { error: 'invalid_client' })),
      );

      await expect(controller.refreshToken({ refreshToken: 'bad-token' })).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
    });

    it('thrown error from refreshToken does NOT expose axios config, headers, or the secret', async () => {
      mockHttpService.post.mockReturnValue(
        throwError(() => makeAxiosError(400, { error: 'invalid_grant' })),
      );

      let caughtError: unknown;
      try {
        await controller.refreshToken({ refreshToken: 'expired-token' });
      } catch (err) {
        caughtError = err;
      }

      const serialized = JSON.stringify(caughtError);
      expect(serialized).not.toContain('config');
      expect(serialized).not.toContain('Authorization');
      expect(serialized).not.toContain('dGVzdC1zZWNyZXQ6dGVzdC1zZWNyZXQ=');
    });
  });

  describe('getMe', () => {
    beforeEach(() => {
      mockHttpService.post.mockReturnValue(of({ data: { data: { iamMeAccount: { id: 'a' } } } }));
    });

    const forwarded = () => mockHttpService.post.mock.calls[0][2].headers.Authorization;

    it('asks the hub with the bearer token of the request', async () => {
      await controller.getMe({ headers: { authorization: 'Bearer from-header' } } as Request);

      expect(forwarded()).toBe('Bearer from-header');
    });

    it('asks the hub with the token of the cookie session', async () => {
      const req = { headers: {} } as Request;
      vi.mocked(extractAccessToken).mockReturnValueOnce('from-session');

      await controller.getMe(req);

      expect(forwarded()).toBe('Bearer from-session');
      expect(req.headers).toEqual({});
    });
  });
});
