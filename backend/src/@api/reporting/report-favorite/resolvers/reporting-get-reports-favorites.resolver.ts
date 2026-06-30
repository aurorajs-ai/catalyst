/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingGetReportsFavoritesHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.get')
export class ReportingGetReportsFavoritesResolver {
  constructor(private readonly handler: ReportingGetReportsFavoritesHandler) {}

  @Query('reportingGetReportsFavorites')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportFavorite[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
