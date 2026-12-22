/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
import { OAuthCreateBrowserSessionInput } from '@api/graphql.js';
import { OAuthDrizzleBrowserSessionRepository } from '@app/o-auth/browser-session/infrastructure/drizzle/o-auth-drizzle-browser-session.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateBrowserSessionService {
  constructor(private readonly repository: OAuthDrizzleBrowserSessionRepository) {}

  async main(payload: OAuthCreateBrowserSessionInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
