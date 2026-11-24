/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { OAuthSession } from '@api/graphql.js';
import { OAuthDrizzleSessionRepository } from '@app/o-auth/session/infrastructure/drizzle/o-auth-drizzle-session.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindSessionService {
  constructor(private readonly repository: OAuthDrizzleSessionRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthSession> {
    const session = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return session;
  }
}
