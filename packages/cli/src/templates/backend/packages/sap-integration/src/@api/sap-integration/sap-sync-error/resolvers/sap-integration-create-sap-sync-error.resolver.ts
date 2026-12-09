/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { SapIntegrationCreateSapSyncErrorInput, SapIntegrationSapSyncError } from '@api/graphql.js';
import { SapIntegrationCreateSapSyncErrorHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncError.create')
export class SapIntegrationCreateSapSyncErrorResolver {
  constructor(private readonly handler: SapIntegrationCreateSapSyncErrorHandler) {}

  @Mutation('sapIntegrationCreateSapSyncError')
  async main(
    @Args('payload') payload: SapIntegrationCreateSapSyncErrorInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncError> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
