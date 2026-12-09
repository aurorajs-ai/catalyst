/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/authorization-code.module.yaml
 */
import { OAuthAuthorizationCode } from '@api/graphql.js';
import { OAuthDeleteAuthorizationCodeByIdHandler } from '@app/o-auth/authorization-code/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.authorizationCode.delete')
export class OAuthDeleteAuthorizationCodeByIdResolver {
  constructor(private readonly handler: OAuthDeleteAuthorizationCodeByIdHandler) {}

  @Mutation('oAuthDeleteAuthorizationCodeById')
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
