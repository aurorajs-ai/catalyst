/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { OAuthUpdateSessionByIdInput } from '@api/graphql.js';
import { OAuthDrizzleSessionRepository } from '@app/o-auth/session/infrastructure/drizzle/o-auth-drizzle-session.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthUpdateSessionByIdService {
  constructor(private readonly repository: OAuthDrizzleSessionRepository) {}

  async main(
    payload: OAuthUpdateSessionByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
