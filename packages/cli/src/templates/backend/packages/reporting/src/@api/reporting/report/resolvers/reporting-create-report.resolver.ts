/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingCreateReportInput, ReportingReport } from '@api/graphql.js';
import { ReportingCreateReportHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.create')
export class ReportingCreateReportResolver {
  constructor(private readonly handler: ReportingCreateReportHandler) {}

  @Mutation('reportingCreateReport')
  async main(
    @Args('payload') payload: ReportingCreateReportInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportingReport> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
