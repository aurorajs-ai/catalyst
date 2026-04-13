/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthAccessToken } from '@api/graphql';
import { OAuthFindAccessTokenHandler } from '@app/o-auth/access-token';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.accessToken.get')
export class OAuthFindAccessTokenResolver {
  constructor(private readonly handler: OAuthFindAccessTokenHandler) {}

  @Query('oAuthFindAccessToken')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthAccessToken> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
