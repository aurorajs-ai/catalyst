import {
  type OAuthBrowserSessionState,
  OAuthStartBrowserImpersonationHandler,
} from '@app/o-auth/flows/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
import { CurrentAccount } from '@aurorajs.dev/core-back';
import { Body, Controller, Header, HttpCode, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { oAuthReadCookieSessionRequest } from './o-auth-read-cookie-session-request.js';

/**
 * `POST /auth/impersonation`. A controller of its own because the permission guard reads the
 * permissions of the class only; the end of an impersonation requires none.
 */
@Controller('auth/impersonation')
@Auth('oAuth.credential.impersonalize')
export class OAuthBrowserImpersonationController {
  constructor(
    private readonly configService: ConfigService,
    private readonly startHandler: OAuthStartBrowserImpersonationHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  start(
    @CurrentAccount() currentAccount: AuthenticatedAccount,
    @Body('targetAccountId', ParseUUIDPipe) targetAccountId: string,
    @Req() req: Request,
  ): Promise<OAuthBrowserSessionState> {
    return this.startHandler.main({
      ...oAuthReadCookieSessionRequest(req, this.configService),
      targetAccountId,
      requesterAccountId: currentAccount.id,
      requesterImpersonatedBy: currentAccount.impersonatedBy,
      requesterAudience: currentAccount.audience,
      ipAddress: req.ip ?? null,
      userAgent: req.headers['user-agent'] ?? null,
    });
  }
}
