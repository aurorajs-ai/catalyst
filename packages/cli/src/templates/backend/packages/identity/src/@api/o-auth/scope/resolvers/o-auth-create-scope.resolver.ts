/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/scope.module.yaml
 */
import { OAuthCreateScopeInput, OAuthScope } from '@api/graphql.js';
import { OAuthCreateScopeHandler } from '@app/o-auth/scope/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.scope.create')
export class OAuthCreateScopeResolver {
  constructor(private readonly handler: OAuthCreateScopeHandler) {}

  @Mutation('oAuthCreateScope')
  async main(
    @Args('payload') payload: OAuthCreateScopeInput,
    @Timezone() timezone?: string,
  ): Promise<OAuthScope> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
