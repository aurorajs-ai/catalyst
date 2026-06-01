/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql';
import { OAuthGetAuthorizationCodesHandler } from '@app/o-auth/authorization-code';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.authorizationCode.get')
export class OAuthGetAuthorizationCodesResolver {
  constructor(private readonly handler: OAuthGetAuthorizationCodesHandler) {}

  @Query('oAuthGetAuthorizationCodes')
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
