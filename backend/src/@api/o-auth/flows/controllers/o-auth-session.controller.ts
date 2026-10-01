import { OAuthHubSessionService } from '@app/o-auth/flows/index.js';
import { oAuthIsAllowedOrigin } from '@app/o-auth/shared/index.js';
import {
  Body,
  Controller,
  ForbiddenException,
  Headers,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';

const THROTTLE_LIMIT = Number(process.env.THROTTLE_OAUTH_SESSION_LIMIT ?? 10);
const THROTTLE_TTL_MS = Number(process.env.THROTTLE_OAUTH_SESSION_TTL_MS ?? 60_000);

/**
 * REST endpoint `POST /api/o-auth/session` — hub session establishment (D2).
 *
 * The frontend posts the access token from the Password grant. This endpoint requires an allowed
 * `Origin` (anti login-CSRF; the only CSRF mechanism here), then a signature-valid `at+jwt` access
 * token WITHOUT an `act` claim whose `o_auth_access_token` row is live. It inserts the
 * `o_auth_session` row and sets the hub_session httpOnly cookie, whose `jti` is that row id. After
 * this, the frontend navigates back to the continue URL (/authorize) which will find the session.
 *
 * An impersonation token (it carries `act`) never creates a session: the cookie would outlive the
 * impersonation token and let the operator keep acting as the target.
 *
 * Token sources accepted (D2 — NEVER in URL):
 *   1. JSON body `{ "access_token": "<jwt>" }` (preferred).
 *   2. Authorization: Bearer <jwt> header.
 *
 * Public endpoint — no @Auth decorator. The token IS the authentication proof.
 */
@Controller('o-auth')
export class OAuthSessionController {
  constructor(
    private readonly sessionService: OAuthHubSessionService,
    private readonly configService: ConfigService,
  ) {}

  @Post('session')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })
  async establish(
    @Body() body: Record<string, unknown>,
    @Headers('authorization') authorization: string | undefined,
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

    const accessToken = resolveAccessToken(body, authorization);
    if (!accessToken) {
      throw new UnauthorizedException({
        error: 'missing_token',
        statusCode: 401,
        error_description: 'The access token is missing.',
      });
    }

    const verified = this.sessionService.verifyAccessToken(accessToken);
    if (
      !verified ||
      verified.actorId !== null ||
      !(await this.sessionService.isAccessTokenLive(verified.jti, verified.accountId))
    ) {
      throw new UnauthorizedException({
        error: 'invalid_token',
        statusCode: 401,
        error_description: 'The access token is missing or invalid.',
      });
    }

    // @Res() without passthrough: true hands full response control to Express —
    // NestJS does NOT apply route-level @Header() metadata in this mode.
    // Set the RFC 6749 §5.1 cache-prevention headers explicitly before sending.
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');

    const { sessionId, expiresAt } = await this.sessionService.createSession(verified.accountId);
    this.sessionService.createSessionCookie(res, sessionId, verified.accountId, expiresAt);
    res.status(204).send();
  }
}

/**
 * Resolves the access token from the request body or Authorization header.
 *
 * Priority: body `access_token` (preferred per D2) > Authorization Bearer header.
 * Returns null when neither source yields a non-empty token.
 *
 * Exported for unit testing only — callers outside this file should prefer
 * the controller, which owns the full HTTP lifecycle.
 */
export function resolveAccessToken(
  body: Record<string, unknown>,
  authorization: string | undefined,
): string | null {
  if (typeof body.access_token === 'string' && body.access_token) {
    return body.access_token;
  }
  if (authorization?.startsWith('Bearer ')) {
    const token = authorization.slice(7).trim();
    return token || null;
  }
  return null;
}
