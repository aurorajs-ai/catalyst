/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthRefreshToken } from '@api/graphql.js';
import { OAuthFindRefreshTokenHandler } from '@app/o-auth/refresh-token/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.refreshToken.get')
export class OAuthFindRefreshTokenResolver {
  constructor(private readonly handler: OAuthFindRefreshTokenHandler) {}

  @Query('oAuthFindRefreshToken')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthRefreshToken> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
