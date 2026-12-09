/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategory } from '@api/graphql.js';
import { ReportingFindReportCategoryByIdHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportCategory.get')
export class ReportingFindReportCategoryByIdResolver {
  constructor(private readonly handler: ReportingFindReportCategoryByIdHandler) {}

  @Query('reportingFindReportCategoryById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportCategory> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
