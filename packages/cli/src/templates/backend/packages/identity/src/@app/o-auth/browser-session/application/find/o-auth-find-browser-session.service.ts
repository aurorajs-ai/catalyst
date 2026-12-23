/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { OAuthBrowserSession } from '@api/graphql.js';
import { OAuthDrizzleBrowserSessionRepository } from '@app/o-auth/browser-session/infrastructure/drizzle/o-auth-drizzle-browser-session.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindBrowserSessionService {
  constructor(private readonly repository: OAuthDrizzleBrowserSessionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthBrowserSession> {
    const browserSession = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return browserSession;
  }
}
