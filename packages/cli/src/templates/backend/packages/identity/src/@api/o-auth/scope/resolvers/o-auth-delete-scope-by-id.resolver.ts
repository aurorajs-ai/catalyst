/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
import { OAuthScope } from '@api/graphql.js';
import { OAuthDeleteScopeByIdHandler } from '@app/o-auth/scope/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.scope.delete')
export class OAuthDeleteScopeByIdResolver {
  constructor(private readonly handler: OAuthDeleteScopeByIdHandler) {}

  @Mutation('oAuthDeleteScopeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<OAuthScope> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
