/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/authorization-code.aurora.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql';
import { OAuthFindAuthorizationCodeHandler } from '@app/o-auth/authorization-code';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.authorizationCode.get')
export class OAuthFindAuthorizationCodeResolver {
  constructor(private readonly handler: OAuthFindAuthorizationCodeHandler) {}

  @Query('oAuthFindAuthorizationCode')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthAuthorizationCode> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
