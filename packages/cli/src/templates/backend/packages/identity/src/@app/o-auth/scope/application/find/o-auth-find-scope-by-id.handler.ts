/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
import { OAuthScope } from '@api/graphql.js';
import { OAuthFindScopeByIdService } from '@app/o-auth/scope/application/find/o-auth-find-scope-by-id.service.js';
import { OAuthScopeFieldSchema } from '@app/o-auth/scope/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class OAuthFindScopeByIdHandler {
  constructor(private readonly findByIdService: OAuthFindScopeByIdService) {}

  @Format(OAuthScopeFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthScope> {
    const scope = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!scope) {
      throw new NotFoundException(`OAuthScope with id: ${id}, not found`);
    }

    return scope;
  }
}
