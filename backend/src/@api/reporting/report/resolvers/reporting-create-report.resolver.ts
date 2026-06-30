/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingCreateReportInput,
  ReportingReport
} from '@api/graphql';
import { ReportingCreateReportHandler } from '@app/reporting/report';
import { Auth } from '@aurora/decorators';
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
