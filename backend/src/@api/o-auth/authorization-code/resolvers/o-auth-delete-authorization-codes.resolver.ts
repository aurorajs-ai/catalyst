/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql.js';
import { OAuthDeleteAuthorizationCodesHandler } from '@app/o-auth/authorization-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.authorizationCode.delete')
export class OAuthDeleteAuthorizationCodesResolver {
  constructor(private readonly handler: OAuthDeleteAuthorizationCodesHandler) {}

  @Mutation('oAuthDeleteAuthorizationCodes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthAuthorizationCode[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
