/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategory } from '@api/graphql.js';
import { ReportingGetReportCategoriesHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportCategory.get')
export class ReportingGetReportCategoriesResolver {
  constructor(private readonly handler: ReportingGetReportCategoriesHandler) {}

  @Query('reportingGetReportCategories')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportCategory[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
