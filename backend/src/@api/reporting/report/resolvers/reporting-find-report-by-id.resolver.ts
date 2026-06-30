/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingReport } from '@api/graphql';
import { ReportingFindReportByIdHandler } from '@app/reporting/report';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.get')
export class ReportingFindReportByIdResolver {
  constructor(private readonly handler: ReportingFindReportByIdHandler) {}

  @Query('reportingFindReportById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReport> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
