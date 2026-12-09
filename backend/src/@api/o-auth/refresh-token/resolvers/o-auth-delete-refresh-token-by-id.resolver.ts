/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/refresh-token.module.yaml
 */
import { OAuthRefreshToken } from '@api/graphql.js';
import { OAuthDeleteRefreshTokenByIdHandler } from '@app/o-auth/refresh-token/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.refreshToken.delete')
export class OAuthDeleteRefreshTokenByIdResolver {
  constructor(private readonly handler: OAuthDeleteRefreshTokenByIdHandler) {}

  @Mutation('oAuthDeleteRefreshTokenById')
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
