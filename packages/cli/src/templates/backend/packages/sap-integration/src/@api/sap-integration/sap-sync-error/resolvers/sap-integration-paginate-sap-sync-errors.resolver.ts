/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-sync-error.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { SapIntegrationPaginateSapSyncErrorsHandler } from '@app/sap-integration/sap-sync-error/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapSyncError.get')
export class SapIntegrationPaginateSapSyncErrorsResolver {
  constructor(private readonly handler: SapIntegrationPaginateSapSyncErrorsHandler) {}

  @Query('sapIntegrationPaginateSapSyncErrors')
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
