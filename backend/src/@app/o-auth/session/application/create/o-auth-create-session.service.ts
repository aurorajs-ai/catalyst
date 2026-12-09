/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
import { OAuthCreateSessionInput } from '@api/graphql.js';
import { OAuthDrizzleSessionRepository } from '@app/o-auth/session/infrastructure/drizzle/o-auth-drizzle-session.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateSessionService {
  constructor(private readonly repository: OAuthDrizzleSessionRepository) {}

  async main(payload: OAuthCreateSessionInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
