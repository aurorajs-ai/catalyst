/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationCreateSapSyncStateInput, SapIntegrationSapSyncState } from '@api/graphql';
import { SapIntegrationCreateSapSyncStateHandler } from '@app/sap-integration/sap-sync-state';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncState.create')
export class SapIntegrationCreateSapSyncStateResolver {
  constructor(private readonly handler: SapIntegrationCreateSapSyncStateHandler) {}

  @Mutation('sapIntegrationCreateSapSyncState')
  async main(
    @Args('payload') payload: SapIntegrationCreateSapSyncStateInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncState> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
