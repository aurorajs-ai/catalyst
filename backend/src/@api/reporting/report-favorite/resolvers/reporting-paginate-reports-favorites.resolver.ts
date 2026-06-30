/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ReportingPaginateReportsFavoritesHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.get')
export class ReportingPaginateReportsFavoritesResolver {
  constructor(private readonly handler: ReportingPaginateReportsFavoritesHandler) {}

  @Query('reportingPaginateReportsFavorites')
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
