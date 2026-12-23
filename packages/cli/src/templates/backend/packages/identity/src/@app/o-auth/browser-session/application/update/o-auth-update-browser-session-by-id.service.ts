/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { OAuthUpdateBrowserSessionByIdInput } from '@api/graphql.js';
import { OAuthDrizzleBrowserSessionRepository } from '@app/o-auth/browser-session/infrastructure/drizzle/o-auth-drizzle-browser-session.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthUpdateBrowserSessionByIdService {
  constructor(private readonly repository: OAuthDrizzleBrowserSessionRepository) {}

  async main(
    payload: OAuthUpdateBrowserSessionByIdInput,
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
