/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application-client.aurora.yaml
 */
import { OAuthApplicationClient } from '@api/graphql.js';
import { OAuthDeleteApplicationClientByIdHandler } from '@app/o-auth/application-client/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('oAuth.applicationClient.delete')
export class OAuthDeleteApplicationClientByIdResolver {
  constructor(private readonly handler: OAuthDeleteApplicationClientByIdHandler) {}

  @Mutation('oAuthDeleteApplicationClientById')
  async main(
    @Args('applicationId') applicationId: string,
    @Args('clientId') clientId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<OAuthApplicationClient> {
    return await this.handler.main(applicationId, clientId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
