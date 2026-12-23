import {
  type OAuthBrowserSessionClient,
  type OAuthBrowserSessionState,
  OAuthCompleteBrowserLoginHandler,
  OAuthEndBrowserSessionHandler,
  OAuthGetBrowserSessionStateHandler,
  OAuthStartBrowserLoginHandler,
  OAuthStartBrowserLogoutHandler,
  OAuthStopBrowserImpersonationHandler,
} from '@app/o-auth/flows/index.js';
import {
  oAuthBrowserLoginCookieName,
  oAuthBrowserSessionCookieName,
  oAuthParseCookie,
  oAuthSerializeBrowserLoginCookie,
  oAuthSerializeBrowserSessionCookie,
} from '@app/o-auth/shared/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  assertBrowserSessionRequestNotForged,
  extractAccessToken,
} from '@aurora/modules/authentication/index.js';
import { HttpService } from '@nestjs/axios';
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  Logger,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { lastValueFrom } from 'rxjs';
import { oAuthReadCookieSessionRequest } from './o-auth-read-cookie-session-request.js';

/**
 * The BFF of the browser session, `/auth/*`. Transport only for the session endpoints: it reads
 * and writes the cookies, and the handlers of `@app/o-auth/flows` hold the logic.
 */
@Controller('auth')
export class OAuthBrowserSessionController {
  private readonly logger = new Logger(OAuthBrowserSessionController.name);
  private readonly hubApiUrl: string;

  /** The `OAuthApplication.code` of this application (`OAUTH_APPLICATION_CODE`). */
  private readonly applicationCode: string;

  private readonly redirectUri: string;
  private readonly frontendUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly startLoginHandler: OAuthStartBrowserLoginHandler,
    private readonly completeLoginHandler: OAuthCompleteBrowserLoginHandler,
    private readonly sessionStateHandler: OAuthGetBrowserSessionStateHandler,
    private readonly endSessionHandler: OAuthEndBrowserSessionHandler,
    private readonly startLogoutHandler: OAuthStartBrowserLogoutHandler,
    private readonly stopImpersonationHandler: OAuthStopBrowserImpersonationHandler,
  ) {
    this.hubApiUrl = this.configService.get('OAUTH_HUB_SERVER_URL', 'http://localhost:8080');

    this.applicationCode = this.configService.get('OAUTH_APPLICATION_CODE', '');

    this.redirectUri = this.configService.get(
      'OAUTH_REDIRECT_URI',
      'http://localhost:4200/callback',
    );
    this.frontendUrl = this.configService.get('APP_FRONTEND_URL', 'http://localhost:4200');
  }

  /** Navigation that starts the Authorization Code + PKCE flow. */
  @Get('login')
  login(@Req() req: Request, @Res() res: Response): void {
    const { redirectUrl, loginToken, loginExpiresAt } = this.startLoginHandler.main(
      this.readCookie(req, oAuthBrowserLoginCookieName(this.configService)),
    );

    res.append(
      'Set-Cookie',
      oAuthSerializeBrowserLoginCookie(this.configService, loginToken, loginExpiresAt),
    );
    res.setHeader('Cache-Control', 'no-store');
    res.redirect(redirectUrl);
  }

  /** The callback of the frontend: exchanges `{code, state}` and opens the browser session. */
  @Post('token')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async exchangeToken(
    @Body('code') code: string,
    @Body('state') state: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<OAuthBrowserSessionState> {
    const signedIn = await this.completeLoginHandler.main({
      code,
      state,
      loginToken: this.readCookie(req, oAuthBrowserLoginCookieName(this.configService)),
      previousSessionToken: this.readSessionToken(req),
      client: this.clientOf(req),
    });

    this.writeSessionCookie(res, signedIn.sessionToken, signedIn.expiresAt);
    return signedIn.state;
  }

  @Get('session')
  @Header('Cache-Control', 'no-store')
  async getSession(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<OAuthBrowserSessionState> {
    this.assertNotForged(req);
    const { state, endedNow } = await this.sessionStateHandler.main(
      this.readSessionToken(req),
      this.clientOf(req),
    );

    if (endedNow) this.writeSessionCookie(res, '', new Date(0));
    return state;
  }

  /** Ends an impersonation. The impersonated account asks, so no permission is required. */
  @Delete('impersonation')
  @Auth()
  @Header('Cache-Control', 'no-store')
  stopImpersonation(@Req() req: Request): Promise<OAuthBrowserSessionState> {
    const { sessionToken, identityKey } = oAuthReadCookieSessionRequest(req, this.configService);

    return this.stopImpersonationHandler.main(sessionToken, identityKey);
  }

  /**
   * Verify the current access token. Protected by Passport JWT + JWKS.
   * Contract unchanged — this is a simple proxy check.
   */
  @Get('verify')
  @Auth()
  verifyToken(@Req() req: Request): { valid: boolean; payload: Record<string, unknown> } {
    return { valid: true, payload: req.user as Record<string, unknown> };
  }

  /**
   * Get the current user's account data, roles, and permissions from the HUB.
   * Protected by Passport JWT + JWKS. Contract unchanged.
   */
  @Get('me')
  @Auth()
  async getMe(@Req() req: Request): Promise<object> {
    // Proxy the iamMeAccount query to the HUB's GraphQL endpoint.
    const response = await lastValueFrom(
      this.httpService.post(
        `${this.hubApiUrl}/graphql`,
        {
          query: `query iamMeAccount {
          iamMeAccount {
            id
            clientId
            email
            username
            isActive
            scopes
            dApplicationCodes
            dPermissions
            dTenants
            meta
            roles {
              id
              name
              defaultRedirection
              hasHiddenVerticalNavigation
            }
            tenants {
              id
              name
            }
            user {
              id
              name
              surname
              langId
              meta
            }
            createdAt
            updatedAt
            deletedAt
          }
        }`,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${extractAccessToken(req)}`,
          },
        },
      ),
    );

    if (response.data.errors) {
      throw new Error(response.data.errors[0]?.message || 'Failed to fetch user data.');
    }

    return response.data.data.iamMeAccount;
  }

  /** Navigation of the RP-initiated logout, after `POST /auth/logout`. */
  @Get('logout')
  logoutRedirect(@Res() res: Response): void {
    res.redirect(this.startLogoutHandler.main());
  }

  /** Sign-out. It takes the token from the session, never from the caller. */
  @Post('logout')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async logout(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): Promise<{ ok: boolean }> {
    this.assertNotForged(req);
    await this.endSessionHandler.main(this.readSessionToken(req));

    this.writeSessionCookie(res, '', new Date(0));
    return { ok: true };
  }

  /**
   * Health/config check endpoint. Exposes non-sensitive configuration for debugging.
   */
  @Get('config')
  getConfig(): Record<string, string> {
    return {
      hubApiUrl: this.hubApiUrl,
      // Expose the application code (not the secret) for diagnostic purposes.
      applicationCode: this.applicationCode,
      redirectUri: this.redirectUri,
      frontendUrl: this.frontendUrl,
      jwksUrl: `${this.hubApiUrl}/.well-known/jwks.json`,
    };
  }

  private assertNotForged(req: Request): void {
    assertBrowserSessionRequestNotForged(
      req,
      this.configService.get<string>('APP_CORS_ORIGIN'),
      this.logger,
    );
  }

  private readCookie(req: Request, name: string): string | null {
    return oAuthParseCookie(req.headers.cookie, name);
  }

  private readSessionToken(req: Request): string | null {
    return this.readCookie(req, oAuthBrowserSessionCookieName(this.configService));
  }

  private writeSessionCookie(res: Response, value: string, expiresAt: Date): void {
    res.append(
      'Set-Cookie',
      oAuthSerializeBrowserSessionCookie(this.configService, value, expiresAt),
    );
  }

  private clientOf(req: Request): OAuthBrowserSessionClient {
    return { ipAddress: req.ip ?? null, userAgent: req.headers['user-agent'] ?? null };
  }
}
