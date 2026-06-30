/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingReport } from '@api/graphql';
import { ReportingFindReportHandler } from '@app/reporting/report';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.get')
export class ReportingFindReportResolver {
  constructor(private readonly handler: ReportingFindReportHandler) {}

  @Query('reportingFindReport')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReport> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
