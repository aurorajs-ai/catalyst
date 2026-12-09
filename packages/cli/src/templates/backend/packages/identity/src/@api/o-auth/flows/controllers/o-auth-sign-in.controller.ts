import { OAuthHubSessionService, OAuthSignInHandler } from '@app/o-auth/flows/index.js';
import { oAuthAssertAllowedOrigin } from '@app/o-auth/shared/index.js';
import { Body, Controller, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { OAUTH_SIGN_IN_THROTTLE } from './o-auth-sign-in.throttle.js';

/**
 * REST endpoint `POST /api/o-auth/sign-in` — credentials sign-in (D8). REST only because it sets
 * a cookie.
 *
 * Pure transport: it checks the request `Origin` (anti login-CSRF, the only CSRF mechanism here,
 * and it runs before anything else), hands the JSON `{ username, password }` to
 * `OAuthSignInHandler` and, when the sign-in is complete, sets the `hub_session` httpOnly cookie
 * and answers 204; when a second factor is needed it answers 200 `{ step, challenge }` and sets no
 * cookie. It issues no token: the SPA then follows `/authorize`, which finds the session.
 *
 * Public endpoint — no @Auth decorator. The credentials ARE the authentication proof.
 *
 * @rule BR-OAUTH-HUBSESSION-007
 */
@Controller('o-auth')
export class OAuthSignInController {
  constructor(
    private readonly handler: OAuthSignInHandler,
    private readonly sessionService: OAuthHubSessionService,
    private readonly configService: ConfigService,
  ) {}

  @Post('sign-in')
  @UseGuards(ThrottlerGuard)
  @Throttle(OAUTH_SIGN_IN_THROTTLE)
  async main(
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    oAuthAssertAllowedOrigin(req, this.configService.get<string>('APP_CORS_ORIGIN'));

    const result = await this.handler.main({
      username: typeof body.username === 'string' ? body.username : undefined,
      password: typeof body.password === 'string' ? body.password : undefined,
    });

    // @Res() without passthrough: true hands full response control to Express —
    // NestJS does NOT apply route-level @Header() metadata in this mode.
    // Set the cache-prevention headers explicitly before sending.
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');

    if (result.kind === 'second-factor') {
      res.status(200).json({ step: result.step, challenge: result.challenge });
      return;
    }

    this.sessionService.createSessionCookie(
      res,
      result.sessionId,
      result.accountId,
      result.expiresAt,
    );
    res.status(204).send();
  }
}
