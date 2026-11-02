/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCode, OAuthCreateAuthorizationCodeInput } from '@api/graphql.js';
import { OAuthCreateAuthorizationCodeHandler } from '@app/o-auth/authorization-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.authorizationCode.create')
export class OAuthCreateAuthorizationCodeResolver {
  constructor(private readonly handler: OAuthCreateAuthorizationCodeHandler) {}

  @Mutation('oAuthCreateAuthorizationCode')
  async main(
    @Args('payload') payload: OAuthCreateAuthorizationCodeInput,
    @Timezone() timezone?: string,
  ): Promise<OAuthAuthorizationCode> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
