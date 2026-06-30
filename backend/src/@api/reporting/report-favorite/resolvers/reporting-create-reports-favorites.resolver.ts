/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingCreateReportFavoriteInput } from '@api/graphql';
import { ReportingCreateReportsFavoritesHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.create')
export class ReportingCreateReportsFavoritesResolver {
  constructor(private readonly handler: ReportingCreateReportsFavoritesHandler) {}

  @Mutation('reportingCreateReportsFavorites')
  async main(
    @Args('payload') payload: ReportingCreateReportFavoriteInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
