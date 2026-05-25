import type { IssueTokenResponse } from '@app/o-auth/issue-token/application/issue-token-response.types';
import { IssueTokenPasswordHandler } from '@app/o-auth/issue-token/application/password/issue-token-password.handler';
import { IssueTokenRefreshHandler } from '@app/o-auth/issue-token/application/refresh/issue-token-refresh.handler';
import {
  InvalidClientError,
  UnsupportedGrantTypeError,
} from '@app/o-auth/issue-token/domain/errors';
import {
  Body,
  Controller,
  Header,
  Headers,
  Post,
  Req,
  UnsupportedMediaTypeException,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request } from 'express';

const THROTTLE_LIMIT = Number(process.env.THROTTLE_OAUTH_TOKEN_LIMIT ?? 5);
const THROTTLE_TTL_MS = Number(process.env.THROTTLE_OAUTH_TOKEN_TTL_MS ?? 60_000);

@Controller('o-auth')
export class IssueTokenController {
  constructor(
    private readonly passwordHandler: IssueTokenPasswordHandler,
    private readonly refreshHandler: IssueTokenRefreshHandler,
  ) {}

  @Post('token')
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: THROTTLE_LIMIT, ttl: THROTTLE_TTL_MS } })
  // RFC 6749 §5.1 — token responses must be served with no-store/no-cache headers so that
  // intermediaries do not retain credentials.
  @Header('Cache-Control', 'no-store')
  @Header('Pragma', 'no-cache')
  async issueToken(
    @Headers('authorization') authorization: string | undefined,
    @Headers('content-type') contentType: string | undefined,
    @Headers('user-agent') userAgent: string | undefined,
    @Req() req: Request,
    @Body() body: Record<string, unknown>,
  ): Promise<IssueTokenResponse> {
    // Strict RFC 6749: only application/x-www-form-urlencoded is accepted.
    if (!contentType || !contentType.toLowerCase().includes('application/x-www-form-urlencoded')) {
      throw new UnsupportedMediaTypeException();
    }

    const credentials = parseBasicAuth(authorization);
    if (!credentials) throw new InvalidClientError();

    const grantType = typeof body.grant_type === 'string' ? body.grant_type : '';
    const ipAddress = extractIp(req);
    const ua = userAgent ?? null;

    if (grantType === 'password') {
      const username = typeof body.username === 'string' ? body.username : '';
      const password = typeof body.password === 'string' ? body.password : '';
      return this.passwordHandler.main({
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret,
        username,
        password,
        ipAddress,
        userAgent: ua,
      });
    }

    if (grantType === 'refresh_token') {
      const refreshToken = typeof body.refresh_token === 'string' ? body.refresh_token : '';
      return this.refreshHandler.main({
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret,
        refreshToken,
        ipAddress,
        userAgent: ua,
      });
    }

    throw new UnsupportedGrantTypeError();
  }
}

function parseBasicAuth(
  header: string | undefined,
): { clientId: string; clientSecret: string } | null {
  if (!header || !header.startsWith('Basic ')) return null;
  const encoded = header.substring('Basic '.length).trim();
  try {
    const decoded = Buffer.from(encoded, 'base64').toString('utf-8');
    const colon = decoded.indexOf(':');
    if (colon === -1) return null;
    return {
      clientId: decoded.substring(0, colon),
      clientSecret: decoded.substring(colon + 1),
    };
  } catch {
    return null;
  }
}

function extractIp(req: Request): string | null {
  return req.ip ?? null;
}
