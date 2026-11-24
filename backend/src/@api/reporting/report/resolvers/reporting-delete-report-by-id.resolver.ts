/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingDeleteReportByIdHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.delete')
export class ReportingDeleteReportByIdResolver {
  constructor(private readonly handler: ReportingDeleteReportByIdHandler) {}

  @Mutation('reportingDeleteReportById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportingReport> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
