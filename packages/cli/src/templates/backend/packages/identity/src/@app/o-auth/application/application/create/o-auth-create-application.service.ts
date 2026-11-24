/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthCreateApplicationInput } from '@api/graphql.js';
import { OAuthDrizzleApplicationRepository } from '@app/o-auth/application/infrastructure/drizzle/o-auth-drizzle-application.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateApplicationService {
  constructor(private readonly repository: OAuthDrizzleApplicationRepository) {}

  async main(payload: OAuthCreateApplicationInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
