/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthCreateApplicationClientInput } from '@api/graphql.js';
import { OAuthCreateApplicationsClientsHandler } from '@app/o-auth/application-client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.applicationClient.create')
export class OAuthCreateApplicationsClientsResolver {
  constructor(private readonly handler: OAuthCreateApplicationsClientsHandler) {}

  @Mutation('oAuthCreateApplicationsClients')
  async main(
    @Args('payload') payload: OAuthCreateApplicationClientInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
