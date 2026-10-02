import { OAuthHubSessionService, OAuthSignInHandler } from '@app/o-auth/flows/index.js';
import { oAuthIsAllowedOrigin } from '@app/o-auth/shared/index.js';
import { Body, Controller, ForbiddenException, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';

const THROTTLE_LIMIT = Number(process.env.THROTTLE_OAUTH_SIGN_IN_LIMIT ?? 5);
const THROTTLE_TTL_MS = Number(process.env.THROTTLE_OAUTH_SIGN_IN_TTL_MS ?? 60_000);

/**
 * REST endpoint `POST /api/o-auth/sign-in` — credentials sign-in (D8). REST only because it sets
 * a cookie.
 *
 * Pure transport: it checks the request `Origin` (anti login-CSRF, the only CSRF mechanism here,
 * and it runs before anything else), hands the JSON `{ username, password }` to
 * `OAuthSignInHandler` and, on success, sets the `hub_session` httpOnly cookie and answers 204.
 * It issues no token: the SPA then follows `/authorize`, which finds the session.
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
  @Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })
  async main(
    @Body() body: Record<string, unknown>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const ownOrigin = `${req.protocol}://${req.get('host')}`;
    if (
      !oAuthIsAllowedOrigin(
        req.headers.origin,
        this.configService.get<string>('APP_CORS_ORIGIN'),
        ownOrigin,
      )
    ) {
      throw new ForbiddenException({
        error: 'access_denied',
        statusCode: 403,
        error_description: 'The request Origin is missing or not allowed.',
      });
    }

    const { accountId, sessionId, expiresAt } = await this.handler.main({
      username: typeof body.username === 'string' ? body.username : undefined,
      password: typeof body.password === 'string' ? body.password : undefined,
    });

    // @Res() without passthrough: true hands full response control to Express —
    // NestJS does NOT apply route-level @Header() metadata in this mode.
    // Set the cache-prevention headers explicitly before sending.
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');

    this.sessionService.createSessionCookie(res, sessionId, accountId, expiresAt);
    res.status(204).send();
  }
}
