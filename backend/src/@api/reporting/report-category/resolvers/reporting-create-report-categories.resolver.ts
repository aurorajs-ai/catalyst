/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingCreateReportCategoryInput } from '@api/graphql';
import { ReportingCreateReportCategoriesHandler } from '@app/reporting/report-category';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportCategory.create')
export class ReportingCreateReportCategoriesResolver {
  constructor(private readonly handler: ReportingCreateReportCategoriesHandler) {}

  @Mutation('reportingCreateReportCategories')
  async main(
    @Args('payload') payload: ReportingCreateReportCategoryInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
