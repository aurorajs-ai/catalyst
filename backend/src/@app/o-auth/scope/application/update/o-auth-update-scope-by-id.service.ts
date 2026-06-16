/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import { OAuthUpdateScopeByIdInput } from '@api/graphql';
import { OAuthSequelizeScopeRepository } from '@app/o-auth/scope';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthUpdateScopeByIdService {
  constructor(private readonly repository: OAuthSequelizeScopeRepository) {}

  async main(
    payload: OAuthUpdateScopeByIdInput,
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
