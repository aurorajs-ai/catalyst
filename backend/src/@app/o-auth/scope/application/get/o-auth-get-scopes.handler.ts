/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import { OAuthScope } from '@api/graphql.js';
import { OAuthGetScopesService } from '@app/o-auth/scope/application/get/o-auth-get-scopes.service.js';
import { OAuthScopeFieldSchema } from '@app/o-auth/scope/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class OAuthGetScopesHandler {
  constructor(private readonly getService: OAuthGetScopesService) {}

  @Format(OAuthScopeFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<OAuthScope[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
