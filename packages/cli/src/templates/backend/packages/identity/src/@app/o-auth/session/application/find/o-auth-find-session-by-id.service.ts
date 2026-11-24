/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { OAuthSession } from '@api/graphql.js';
import { OAuthDrizzleSessionRepository } from '@app/o-auth/session/infrastructure/drizzle/o-auth-drizzle-session.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindSessionByIdService {
  constructor(private readonly repository: OAuthDrizzleSessionRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthSession> {
    const session = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    return session;
  }
}
