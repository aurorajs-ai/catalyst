/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingReport } from '@api/graphql';
import { ReportingGetReportsHandler } from '@app/reporting/report';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.get')
export class ReportingGetReportsResolver {
  constructor(private readonly handler: ReportingGetReportsHandler) {}

  @Query('reportingGetReports')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReport[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
