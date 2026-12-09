/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { OAuthPaginateRefreshTokensHandler } from '@app/o-auth/refresh-token/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.refreshToken.get')
export class OAuthPaginateRefreshTokensResolver {
  constructor(private readonly handler: OAuthPaginateRefreshTokensHandler) {}

  @Query('oAuthPaginateRefreshTokens')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
