/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import {
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorByIdInput,
} from '@api/graphql';
import { SapIntegrationUpsertSapSyncErrorHandler } from '@app/sap-integration/sap-sync-error';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncError.upsert')
export class SapIntegrationUpsertSapSyncErrorResolver {
  constructor(private readonly handler: SapIntegrationUpsertSapSyncErrorHandler) {}

  @Mutation('sapIntegrationUpsertSapSyncError')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapSyncErrorByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncError> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
