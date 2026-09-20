/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClient } from '@api/graphql.js';
import { OAuthFindApplicationClientByIdHandler } from '@app/o-auth/application-client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.applicationClient.get')
export class OAuthFindApplicationClientByIdResolver {
  constructor(private readonly handler: OAuthFindApplicationClientByIdHandler) {}

  @Query('oAuthFindApplicationClientById')
  async main(
    @Args('applicationId') applicationId: string,
    @Args('clientId') clientId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<OAuthApplicationClient> {
    return await this.handler.main(applicationId, clientId, constraint, {
      timezone,
    });
  }
}
