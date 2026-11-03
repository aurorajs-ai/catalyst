import {
  OAuthConfirmTwoFactorEnrollmentHandler,
  OAuthHubSessionService,
} from '@app/o-auth/flows/index.js';
import { oAuthAssertAllowedOrigin } from '@app/o-auth/shared/index.js';
import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { OAUTH_SIGN_IN_THROTTLE } from './o-auth-sign-in.throttle.js';

/**
 * REST endpoint `POST /api/o-auth/sign-in/two-factor/enrollment/confirmation` — step 2 of the
 * forced enrollment. Pure transport: Origin check first, then `{ challenge, code }` to
 * `OAuthConfirmTwoFactorEnrollmentHandler`; on acceptance it sets the `hub_session` httpOnly cookie
 * and answers 200 `{ recoveryCodes }` with `no-store` (the codes are shown this once).
 *
 * Public endpoint — the enrollment challenge plus the first code are the proof.
 *
 * @rule BR-OAUTH-HUBSESSION-007
 */
@Controller('o-auth')
export class OAuthConfirmTwoFactorEnrollmentController {
  constructor(
    private readonly handler: OAuthConfirmTwoFactorEnrollmentHandler,
    private readonly sessionService: OAuthHubSessionService,
    private readonly configService: ConfigService,
  ) {}

  @Post('sign-in/two-factor/enrollment/confirmation')
  @UseGuards(ThrottlerGuard)
  @Throttle(OAUTH_SIGN_IN_THROTTLE)
  async main(
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    oAuthAssertAllowedOrigin(req, this.configService.get<string>('APP_CORS_ORIGIN'));

    const { accountId, sessionId, expiresAt, recoveryCodes } = await this.handler.main({
      challenge: typeof body.challenge === 'string' ? body.challenge : undefined,
      code: typeof body.code === 'string' ? body.code : undefined,
    });

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');

    this.sessionService.createSessionCookie(res, sessionId, accountId, expiresAt);
    res.status(200).json({ recoveryCodes });
  }
}
