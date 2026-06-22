/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql';
import { SapIntegrationDeleteSapSyncStateByIdHandler } from '@app/sap-integration/sap-sync-state';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncState.delete')
export class SapIntegrationDeleteSapSyncStateByIdResolver {
  constructor(private readonly handler: SapIntegrationDeleteSapSyncStateByIdHandler) {}

  @Mutation('sapIntegrationDeleteSapSyncStateById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncState> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
