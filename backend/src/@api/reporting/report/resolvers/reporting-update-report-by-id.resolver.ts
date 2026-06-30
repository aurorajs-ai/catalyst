/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingUpdateReportByIdInput,
  ReportingReport
} from '@api/graphql';
import { ReportingUpdateReportByIdHandler } from '@app/reporting/report';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.update')
export class ReportingUpdateReportByIdResolver {
  constructor(private readonly handler: ReportingUpdateReportByIdHandler) {}

  @Mutation('reportingUpdateReportById')
  async main(
    @Args('payload') payload: ReportingUpdateReportByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportingReport> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
