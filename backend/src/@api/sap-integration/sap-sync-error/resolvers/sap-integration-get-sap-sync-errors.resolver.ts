/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { SapIntegrationSapSyncError } from '@api/graphql';
import { SapIntegrationGetSapSyncErrorsHandler } from '@app/sap-integration/sap-sync-error';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncError.get')
export class SapIntegrationGetSapSyncErrorsResolver {
  constructor(private readonly handler: SapIntegrationGetSapSyncErrorsHandler) {}

  @Query('sapIntegrationGetSapSyncErrors')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapSyncError[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
