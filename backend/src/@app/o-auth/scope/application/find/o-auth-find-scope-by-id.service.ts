/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import { OAuthScope } from '@api/graphql';
import { OAuthSequelizeScopeRepository } from '@app/o-auth/scope';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthFindScopeByIdService {
  constructor(private readonly repository: OAuthSequelizeScopeRepository) {}

  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthScope> {
    return await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });
  }
}
