/**
 * @aurora-catalyst-generated
 * @source cliter/sap-integration/sap-sync-error.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { SapIntegrationPaginateSapSyncErrorsHandler } from '@app/sap-integration/sap-sync-error';
import { Auth } from '@aurora/decorators';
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
