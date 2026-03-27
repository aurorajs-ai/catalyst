import { Auth } from '@aurora/decorators';
import { HttpService } from '@nestjs/axios';
import { Body, Controller, Get, Post, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { randomBytes } from 'node:crypto';
import { lastValueFrom } from 'rxjs';

@Controller('auth')
export class AuthController {
  private readonly hubApiUrl: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly redirectUri: string;
  private readonly frontendUrl: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly httpService: HttpService,
  ) {
    this.hubApiUrl = this.configService.get(
      'HUB_API_URL',
      'http://localhost:8080',
    );
    this.clientId = this.configService.get('OAUTH_CLIENT_ID', '');
    this.clientSecret = this.configService.get('OAUTH_CLIENT_SECRET', '');
    this.redirectUri = this.configService.get(
      'OAUTH_REDIRECT_URI',
      'http://localhost:4200/callback',
    );
    this.frontendUrl = this.configService.get(
      'FRONTEND_URL',
      'http://localhost:4200',
    );
  }

  /**
   * Step 1: Satellite frontend calls this to start the OAuth flow.
   * Redirects the browser to the HUB's /api/o-auth/authorize endpoint.
   */
  @Get('login')
  login(@Res() res: Response): void {
    const state = randomBytes(16).toString('hex');
    const authorizeUrl = new URL(`${this.hubApiUrl}/api/o-auth/authorize`);
    authorizeUrl.searchParams.set('client_id', this.clientId);
    authorizeUrl.searchParams.set('redirect_uri', this.redirectUri);
    authorizeUrl.searchParams.set('response_type', 'code');
    authorizeUrl.searchParams.set('state', state);

    console.log(
      `[AUTH] Redirecting to HUB authorize: ${authorizeUrl.toString()}`,
    );
    res.redirect(authorizeUrl.toString());
  }

  /**
   * Step 2: Exchange the authorization code for tokens.
   * No guard here — this is the initial token acquisition.
   */
  @Post('token')
  async exchangeToken(
    @Body() body: { code: string; state: string },
  ): Promise<{ accessToken: string; refreshToken: string }> {
    console.log(`[AUTH] Exchanging code: ${body.code.substring(0, 8)}...`);

    const response = await lastValueFrom(
      this.httpService.post(
        `${this.hubApiUrl}/api/o-auth/credentials`,
        {
          grantType: 'AUTHORIZATION_CODE',
          code: body.code,
          clientId: this.clientId,
          clientSecret: this.clientSecret,
          redirectUri: this.redirectUri,
        },
        {
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    const { accessToken, refreshToken } = response.data;
    console.log(`[AUTH] Token exchange successful`);

    return { accessToken, refreshToken };
  }

  /**
   * Verify the current token. Protected by Passport JWT + JWKS.
   */
  @Get('verify')
  @Auth()
  verifyToken(@Req() req: Request): {
    valid: boolean;
    payload: Record<string, unknown>;
  } {
    return { valid: true, payload: req.user as Record<string, unknown> };
  }

  /**
   * Refresh the access token using a valid refresh token.
   * No guard — the refresh token is the credential.
   */
  @Post('refresh')
  async refreshToken(
    @Body() body: { refreshToken: string },
  ): Promise<{ accessToken: string; refreshToken: string }> {
    console.log('[AUTH] Refreshing token...');

    const response = await lastValueFrom(
      this.httpService.post(
        `${this.hubApiUrl}/api/o-auth/credentials`,
        {
          grantType: 'REFRESH_TOKEN',
          refreshToken: body.refreshToken,
        },
        {
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    const { accessToken, refreshToken } = response.data;
    console.log(`[AUTH] Token refreshed successfully`);

    return { accessToken, refreshToken };
  }

  /**
   * Get the current user's account data, roles, and permissions from the HUB.
   * Protected by Passport JWT + JWKS.
   */
  @Get('me')
  @Auth()
  async getMe(@Req() req: Request): Promise<object> {
    const authorization = req.headers.authorization;

    // proxy the iamMeAccount query to the HUB's GraphQL endpoint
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
            Authorization: authorization,
          },
        },
      ),
    );

    if (response.data.errors) {
      throw new Error(
        response.data.errors[0]?.message || 'Failed to fetch user data.',
      );
    }

    return response.data.data.iamMeAccount;
  }

  /**
   * Logout — placeholder for server-side token revocation.
   */
  @Post('logout')
  logout(): { ok: boolean } {
    // In a full implementation, revoke the refresh token on the HUB here
    return { ok: true };
  }

  /**
   * Health/config check endpoint.
   */
  @Get('config')
  getConfig() {
    return {
      hubApiUrl: this.hubApiUrl,
      clientId: this.clientId,
      redirectUri: this.redirectUri,
      frontendUrl: this.frontendUrl,
      jwksUrl: `${this.hubApiUrl}/.well-known/jwks.json`,
    };
  }
}
