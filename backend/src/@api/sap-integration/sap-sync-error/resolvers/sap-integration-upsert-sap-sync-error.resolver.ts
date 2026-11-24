/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpsertSapSyncErrorHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
