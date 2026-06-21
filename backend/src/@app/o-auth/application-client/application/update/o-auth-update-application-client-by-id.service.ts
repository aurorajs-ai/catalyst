/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthUpdateApplicationClientByIdInput } from '@api/graphql';
import { OAuthSequelizeApplicationClientRepository } from '@app/o-auth/application-client';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthUpdateApplicationClientByIdService {
  constructor(private readonly repository: OAuthSequelizeApplicationClientRepository) {}

  async main(
    payload: OAuthUpdateApplicationClientByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    // update by id
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
