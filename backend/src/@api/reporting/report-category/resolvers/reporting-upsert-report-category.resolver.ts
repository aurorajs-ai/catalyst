/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategory, ReportingUpdateReportCategoryByIdInput } from '@api/graphql';
import { ReportingUpsertReportCategoryHandler } from '@app/reporting/report-category';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportCategory.upsert')
export class ReportingUpsertReportCategoryResolver {
  constructor(private readonly handler: ReportingUpsertReportCategoryHandler) {}

  @Mutation('reportingUpsertReportCategory')
  async main(
    @Args('payload') payload: ReportingUpdateReportCategoryByIdInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportingReportCategory> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
