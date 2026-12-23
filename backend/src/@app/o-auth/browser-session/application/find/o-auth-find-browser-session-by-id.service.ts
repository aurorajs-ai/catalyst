/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { OAuthBrowserSession } from '@api/graphql.js';
import { OAuthDrizzleBrowserSessionRepository } from '@app/o-auth/browser-session/infrastructure/drizzle/o-auth-drizzle-browser-session.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindBrowserSessionByIdService {
  constructor(private readonly repository: OAuthDrizzleBrowserSessionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthBrowserSession> {
    const browserSession = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return browserSession;
  }
}
