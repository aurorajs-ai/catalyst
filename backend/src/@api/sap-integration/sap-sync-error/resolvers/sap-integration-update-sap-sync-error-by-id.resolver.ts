/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import {
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorByIdInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapSyncErrorByIdHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncError.update')
export class SapIntegrationUpdateSapSyncErrorByIdResolver {
  constructor(private readonly handler: SapIntegrationUpdateSapSyncErrorByIdHandler) {}

  @Mutation('sapIntegrationUpdateSapSyncErrorById')
  async main(
    @Args('payload') payload: SapIntegrationUpdateSapSyncErrorByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<SapIntegrationSapSyncError> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
