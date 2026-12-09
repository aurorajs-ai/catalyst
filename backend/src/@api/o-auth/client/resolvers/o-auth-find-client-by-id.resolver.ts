/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
import { OAuthClient } from '@api/graphql.js';
import { OAuthFindClientByIdHandler } from '@app/o-auth/client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.client.get')
export class OAuthFindClientByIdResolver {
  constructor(private readonly handler: OAuthFindClientByIdHandler) {}

  @Query('oAuthFindClientById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthClient> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
