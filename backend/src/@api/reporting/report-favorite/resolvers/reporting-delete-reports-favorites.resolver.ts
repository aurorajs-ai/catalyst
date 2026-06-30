/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingDeleteReportsFavoritesHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.delete')
export class ReportingDeleteReportsFavoritesResolver {
  constructor(private readonly handler: ReportingDeleteReportsFavoritesHandler) {}

  @Mutation('reportingDeleteReportsFavorites')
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
