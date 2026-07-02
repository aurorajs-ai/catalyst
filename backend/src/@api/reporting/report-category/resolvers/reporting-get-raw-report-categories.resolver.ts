/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategory } from '@api/graphql';
import { ReportingGetRawReportCategoriesHandler } from '@app/reporting/report-category';
import { Auth } from '@aurora/decorators';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportCategory.get')
export class ReportingGetRawReportCategoriesResolver {
  constructor(private readonly handler: ReportingGetRawReportCategoriesHandler) {}

  @Query('reportingGetRawReportCategories')
  async main(
    @Args('sql') sql?: string,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportCategory[]> {
    return await this.handler.main(sql, {
      timezone,
    });
  }
}
