/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingCreateReportCategoryInput, ReportingReportCategory } from '@api/graphql.js';
import { ReportingCreateReportCategoryHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportCategory.create')
export class ReportingCreateReportCategoryResolver {
  constructor(private readonly handler: ReportingCreateReportCategoryHandler) {}

  @Mutation('reportingCreateReportCategory')
  async main(
    @Args('payload') payload: ReportingCreateReportCategoryInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportingReportCategory> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
