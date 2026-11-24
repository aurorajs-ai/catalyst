/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import {
  SapIntegrationSapSyncError,
  SapIntegrationUpdateSapSyncErrorsInput,
} from '@api/graphql.js';
import { SapIntegrationUpdateSapSyncErrorsHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
