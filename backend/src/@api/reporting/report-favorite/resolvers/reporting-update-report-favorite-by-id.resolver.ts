/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingUpdateReportFavoriteByIdInput,
  ReportingReportFavorite
} from '@api/graphql';
import { ReportingUpdateReportFavoriteByIdHandler } from '@app/reporting/report-favorite';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.update')
export class ReportingUpdateReportFavoriteByIdResolver {
  constructor(private readonly handler: ReportingUpdateReportFavoriteByIdHandler) {}

  @Mutation('reportingUpdateReportFavoriteById')
  async main(
    @Args('payload') payload: ReportingUpdateReportFavoriteByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportFavorite> {
    return await this.handler.main(payload, constraint, {
      timezone,
    });
  }
}
