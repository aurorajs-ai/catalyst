import { OAuthHubSessionService, OAuthSignInTwoFactorHandler } from '@app/o-auth/flows/index.js';
import { oAuthAssertAllowedOrigin } from '@app/o-auth/shared/index.js';
import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { OAUTH_SIGN_IN_THROTTLE } from './o-auth-sign-in.throttle.js';

/**
 * REST endpoint `POST /api/o-auth/sign-in/two-factor` — the second step of a sign-in. REST only
 * because it sets a cookie.
 *
 * Pure transport: checks the request `Origin` FIRST (so a forged post checks no code and consumes
 * no challenge), hands the JSON `{ challenge, code }` or `{ challenge, recoveryCode }` to
 * `OAuthSignInTwoFactorHandler` and, when it accepts, sets the `hub_session` httpOnly cookie and
 * answers 204. Every refusal is an error response with no cookie.
 *
 * Public endpoint — no @Auth decorator: the challenge plus the code ARE the authentication proof.
 *
 * @rule BR-OAUTH-HUBSESSION-007
 */
@Controller('o-auth')
export class OAuthSignInTwoFactorController {
  constructor(
    private readonly handler: OAuthSignInTwoFactorHandler,
    private readonly sessionService: OAuthHubSessionService,
    private readonly configService: ConfigService,
  ) {}

  @Post('sign-in/two-factor')
  @UseGuards(ThrottlerGuard)
  @Throttle(OAUTH_SIGN_IN_THROTTLE)
  async main(
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    oAuthAssertAllowedOrigin(req, this.configService.get<string>('APP_CORS_ORIGIN'));

    const { accountId, sessionId, expiresAt } = await this.handler.main({
      challenge: typeof body.challenge === 'string' ? body.challenge : undefined,
      code: typeof body.code === 'string' ? body.code : undefined,
      recoveryCode: typeof body.recoveryCode === 'string' ? body.recoveryCode : undefined,
    });

    // @Res() without passthrough: route-level @Header() metadata is NOT applied, so the
    // cache-prevention headers are set explicitly.
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');

    this.sessionService.createSessionCookie(res, sessionId, accountId, expiresAt);
    res.status(204).send();
  }
}
