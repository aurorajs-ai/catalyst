/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { OAuthBrowserSession } from '@api/graphql.js';
import { OAuthFindBrowserSessionService } from '@app/o-auth/browser-session/application/find/o-auth-find-browser-session.service.js';
import { OAuthBrowserSessionFieldSchema } from '@app/o-auth/browser-session/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindBrowserSessionHandler {
  constructor(private readonly findService: OAuthFindBrowserSessionService) {}

  @Format(OAuthBrowserSessionFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthBrowserSession> {
    const browserSession = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!browserSession) {
      throw new NotFoundException(`OAuthBrowserSession not found`);
    }

    return browserSession;
  }
}
