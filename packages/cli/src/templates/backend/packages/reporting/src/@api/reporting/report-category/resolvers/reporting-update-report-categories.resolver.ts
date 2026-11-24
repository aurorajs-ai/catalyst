/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategory, ReportingUpdateReportCategoriesInput } from '@api/graphql.js';
import { ReportingUpdateReportCategoriesHandler } from '@app/reporting/report-category/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportCategory.update')
export class ReportingUpdateReportCategoriesResolver {
  constructor(private readonly handler: ReportingUpdateReportCategoriesHandler) {}

  @Mutation('reportingUpdateReportCategories')
  async main(
    @Args('payload') payload: ReportingUpdateReportCategoriesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportingReportCategory[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
