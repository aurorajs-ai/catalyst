/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingUpdateReportsInput,
  ReportingReport
} from '@api/graphql';
import { ReportingUpdateReportsHandler } from '@app/reporting/report';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.update')
export class ReportingUpdateReportsResolver {
  constructor(private readonly handler: ReportingUpdateReportsHandler) {}

  @Mutation('reportingUpdateReports')
  async main(
    @Args('payload') payload: ReportingUpdateReportsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportingReport[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
