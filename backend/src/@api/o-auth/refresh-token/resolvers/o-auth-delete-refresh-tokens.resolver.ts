/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthRefreshToken } from '@api/graphql';
import { OAuthDeleteRefreshTokensHandler } from '@app/o-auth/refresh-token';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.refreshToken.delete')
export class OAuthDeleteRefreshTokensResolver {
  constructor(private readonly handler: OAuthDeleteRefreshTokensHandler) {}

  @Mutation('oAuthDeleteRefreshTokens')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthRefreshToken[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
