/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/access-token.module.yaml
 */
import { OAuthCountAccessTokenHandler } from '@app/o-auth/access-token/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.accessToken.get')
export class OAuthCountAccessTokenResolver {
  constructor(private readonly handler: OAuthCountAccessTokenHandler) {}

  @Query('oAuthCountAccessToken')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<number> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
