/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingCreateReportFavoriteInput,
  ReportingReportFavorite
} from '@api/graphql';
import { ReportingCreateReportFavoriteHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.create')
export class ReportingCreateReportFavoriteResolver {
  constructor(private readonly handler: ReportingCreateReportFavoriteHandler) {}

  @Mutation('reportingCreateReportFavorite')
  async main(
    @Args('payload') payload: ReportingCreateReportFavoriteInput,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportFavorite> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
