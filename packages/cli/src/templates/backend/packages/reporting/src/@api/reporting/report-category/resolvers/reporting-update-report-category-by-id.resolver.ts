/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategory, ReportingUpdateReportCategoryByIdInput } from '@api/graphql.js';
import { ReportingUpdateReportCategoryByIdHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportCategory.update')
export class ReportingUpdateReportCategoryByIdResolver {
  constructor(private readonly handler: ReportingUpdateReportCategoryByIdHandler) {}

  @Mutation('reportingUpdateReportCategoryById')
  async main(
    @Args('payload') payload: ReportingUpdateReportCategoryByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportingReportCategory> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
