/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { OAuthCreateClientInput } from '@api/graphql';
import { OAuthSequelizeClientRepository } from '@app/o-auth/client';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthCreateClientService {
  constructor(private readonly repository: OAuthSequelizeClientRepository) {}

  async main(payload: OAuthCreateClientInput, handlerMeta?: HandlerMeta): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
