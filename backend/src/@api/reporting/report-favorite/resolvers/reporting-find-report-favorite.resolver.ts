/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingFindReportFavoriteHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.get')
export class ReportingFindReportFavoriteResolver {
  constructor(private readonly handler: ReportingFindReportFavoriteHandler) {}

  @Query('reportingFindReportFavorite')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportFavorite> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
