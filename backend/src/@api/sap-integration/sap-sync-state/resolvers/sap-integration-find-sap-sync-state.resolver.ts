/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-state.aurora.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql';
import { SapIntegrationFindSapSyncStateHandler } from '@app/sap-integration/sap-sync-state';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncState.get')
export class SapIntegrationFindSapSyncStateResolver {
  constructor(private readonly handler: SapIntegrationFindSapSyncStateHandler) {}

  @Query('sapIntegrationFindSapSyncState')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<SapIntegrationSapSyncState> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
