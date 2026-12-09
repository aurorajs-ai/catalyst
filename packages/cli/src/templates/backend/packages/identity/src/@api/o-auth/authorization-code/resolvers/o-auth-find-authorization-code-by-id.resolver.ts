/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql.js';
import { OAuthFindAuthorizationCodeByIdHandler } from '@app/o-auth/authorization-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.authorizationCode.get')
export class OAuthFindAuthorizationCodeByIdResolver {
  constructor(private readonly handler: OAuthFindAuthorizationCodeByIdHandler) {}

  @Query('oAuthFindAuthorizationCodeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthAuthorizationCode> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
