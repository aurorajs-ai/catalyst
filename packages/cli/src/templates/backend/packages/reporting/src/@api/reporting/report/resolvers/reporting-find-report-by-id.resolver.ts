/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingFindReportByIdHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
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
