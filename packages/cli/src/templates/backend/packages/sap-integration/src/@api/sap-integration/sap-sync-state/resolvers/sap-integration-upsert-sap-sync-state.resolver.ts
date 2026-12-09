/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import {
  SapIntegrationSapSyncState,
  SapIntegrationUpdateSapSyncStateByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpsertSapSyncStateHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncState.upsert')
export class SapIntegrationUpsertSapSyncStateResolver {
  constructor(private readonly handler: SapIntegrationUpsertSapSyncStateHandler) {}

  @Mutation('sapIntegrationUpsertSapSyncState')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapSyncStateByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncState> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
