/**
 * @aurora-catalyst-generated
 * @source blueprint/sap-integration/sap-pull-record.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { SapIntegrationPaginateSapPullRecordsHandler } from '@app/sap-integration/sap-pull-record/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('sapIntegration.sapPullRecord.get')
export class SapIntegrationPaginateSapPullRecordsResolver {
  constructor(private readonly handler: SapIntegrationPaginateSapPullRecordsHandler) {}

  @Query('sapIntegrationPaginateSapPullRecords')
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
