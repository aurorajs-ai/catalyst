/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-state.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { SapIntegrationPaginateSapSyncStatesHandler } from '@app/sap-integration/sap-sync-state/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncState.get')
export class SapIntegrationPaginateSapSyncStatesResolver {
  constructor(private readonly handler: SapIntegrationPaginateSapSyncStatesHandler) {}

  @Query('sapIntegrationPaginateSapSyncStates')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
