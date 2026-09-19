/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/refresh-token.aurora.yaml
 */
import { OAuthRefreshToken } from '@api/graphql.js';
import { OAuthFindRefreshTokenByIdHandler } from '@app/o-auth/refresh-token/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.refreshToken.get')
export class OAuthFindRefreshTokenByIdResolver {
  constructor(private readonly handler: OAuthFindRefreshTokenByIdHandler) {}

  @Query('oAuthFindRefreshTokenById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthRefreshToken> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
