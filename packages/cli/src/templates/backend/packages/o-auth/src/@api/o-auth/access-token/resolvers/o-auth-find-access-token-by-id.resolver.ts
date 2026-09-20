/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
import { OAuthAccessToken } from '@api/graphql.js';
import { OAuthFindAccessTokenByIdHandler } from '@app/o-auth/access-token/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.accessToken.get')
export class OAuthFindAccessTokenByIdResolver {
  constructor(private readonly handler: OAuthFindAccessTokenByIdHandler) {}

  @Query('oAuthFindAccessTokenById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthAccessToken> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
