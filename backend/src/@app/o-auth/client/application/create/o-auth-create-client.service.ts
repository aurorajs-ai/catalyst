/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { OAuthCreateClientInput } from '@api/graphql.js';
import { OAuthDrizzleClientRepository } from '@app/o-auth/client/infrastructure/drizzle/o-auth-drizzle-client.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateClientService {
  constructor(private readonly repository: OAuthDrizzleClientRepository) {}

  async main(payload: OAuthCreateClientInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
