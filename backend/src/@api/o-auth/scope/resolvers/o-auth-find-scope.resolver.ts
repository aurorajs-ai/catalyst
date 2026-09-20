/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/scope.aurora.yaml
 */
import { OAuthScope } from '@api/graphql.js';
import { OAuthFindScopeHandler } from '@app/o-auth/scope/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.scope.get')
export class OAuthFindScopeResolver {
  constructor(private readonly handler: OAuthFindScopeHandler) {}

  @Query('oAuthFindScope')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthScope> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
