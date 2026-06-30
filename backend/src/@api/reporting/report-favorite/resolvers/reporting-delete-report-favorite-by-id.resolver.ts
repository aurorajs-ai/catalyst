/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingDeleteReportFavoriteByIdHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.delete')
export class ReportingDeleteReportFavoriteByIdResolver {
  constructor(private readonly handler: ReportingDeleteReportFavoriteByIdHandler) {}

  @Mutation('reportingDeleteReportFavoriteById')
  async main(
    @Args('reportId') reportId: string,
    @Args('accountId') accountId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportFavorite> {
    return await this.handler.main(reportId, accountId, constraint, {
      timezone,
    });
  }
}
