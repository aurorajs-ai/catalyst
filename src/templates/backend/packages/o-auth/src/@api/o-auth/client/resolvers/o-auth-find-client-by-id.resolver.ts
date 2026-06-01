/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/client.aurora.yaml
 */
import { OAuthClient } from '@api/graphql';
import { OAuthFindClientByIdHandler } from '@app/o-auth/client';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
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
