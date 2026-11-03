import { OAuthStartTwoFactorEnrollmentHandler } from '@app/o-auth/flows/index.js';
import { oAuthAssertAllowedOrigin } from '@app/o-auth/shared/index.js';
import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { OAUTH_SIGN_IN_THROTTLE } from './o-auth-sign-in.throttle.js';

/**
 * REST endpoint `POST /api/o-auth/sign-in/two-factor/enrollment` — step 1 of the forced enrollment
 * inside a sign-in. Pure transport: Origin check first, then `{ challenge }` to
 * `OAuthStartTwoFactorEnrollmentHandler`, answered 200 `{ otpauthUri, secret }` with `no-store`
 * (the secret must never be cached). It sets no cookie: the sign-in is not finished.
 *
 * Public endpoint — the enrollment challenge is the proof.
 *
 * @rule BR-OAUTH-HUBSESSION-007
 */
@Controller('o-auth')
export class OAuthStartTwoFactorEnrollmentController {
  constructor(
    private readonly handler: OAuthStartTwoFactorEnrollmentHandler,
    private readonly configService: ConfigService,
  ) {}

  @Post('sign-in/two-factor/enrollment')
  @UseGuards(ThrottlerGuard)
  @Throttle(OAUTH_SIGN_IN_THROTTLE)
  async main(
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    oAuthAssertAllowedOrigin(req, this.configService.get<string>('APP_CORS_ORIGIN'));

    const enrollment = await this.handler.main({
      challenge: typeof body.challenge === 'string' ? body.challenge : undefined,
    });

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    res.status(200).json({ otpauthUri: enrollment.otpauthUri, secret: enrollment.secret });
  }
}
