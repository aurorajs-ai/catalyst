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
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { Request } from 'express';
import { of } from 'rxjs';

import { OAuthBrowserSessionController } from './o-auth-browser-session.controller.js';

// The real extractor, observable: the token of a cookie session is stored by the guard, not here.
vi.mock('@aurora/modules/authentication/index.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@aurora/modules/authentication/index.js')>();
  return { ...actual, extractAccessToken: vi.fn(actual.extractAccessToken) };
});

/**
 * Unit tests of what the controller itself still does: `/auth/me`. The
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
