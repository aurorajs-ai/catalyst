/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
import { OAuthApplication } from '@api/graphql.js';
import { OAuthFindApplicationByIdHandler } from '@app/o-auth/application/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.application.get')
export class OAuthFindApplicationByIdResolver {
  constructor(private readonly handler: OAuthFindApplicationByIdHandler) {}

  @Query('oAuthFindApplicationById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthApplication> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
