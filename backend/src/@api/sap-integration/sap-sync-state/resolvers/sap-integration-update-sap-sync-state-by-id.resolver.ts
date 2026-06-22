/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import {
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStateByIdInput,
} from '@api/graphql';
import { SapIntegrationUpdateSapSyncStateByIdHandler } from '@app/sap-integration/sap-sync-state';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncState.update')
export class SapIntegrationUpdateSapSyncStateByIdResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapSyncStateByIdHandler) {}

  @Mutation('sapIntegrationUpdateSapSyncStateById')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapSyncStateByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncState> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
