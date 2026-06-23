/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { SapIntegrationSapSyncError, SapIntegrationUpdateSapSyncErrorsInput } from '@api/graphql';
import { SapIntegrationUpdateSapSyncErrorsHandler } from '@app/sap-integration/sap-sync-error';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncError.update')
export class SapIntegrationUpdateSapSyncErrorsResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapSyncErrorsHandler) {}

  @Mutation('sapIntegrationUpdateSapSyncErrors')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapSyncErrorsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncError[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
