/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
import { OAuthScope, OAuthUpdateScopeByIdInput } from '@api/graphql.js';
import { OAuthUpdateScopeByIdHandler } from '@app/o-auth/scope/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.scope.update')
export class OAuthUpdateScopeByIdResolver {
  constructor(private readonly handler: OAuthUpdateScopeByIdHandler) {}

  @Mutation('oAuthUpdateScopeById')
  async main(
    @Args('payload') payload: OAuthUpdateScopeByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<OAuthScope> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
