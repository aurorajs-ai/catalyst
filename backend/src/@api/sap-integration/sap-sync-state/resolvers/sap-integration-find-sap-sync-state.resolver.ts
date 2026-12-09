/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { SapIntegrationSapSyncState } from '@api/graphql.js';
import { SapIntegrationFindSapSyncStateHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
