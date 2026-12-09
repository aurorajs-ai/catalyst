/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ReportingPaginateReportCategoriesService } from '@app/reporting/report-category/application/paginate/reporting-paginate-report-categories.service.js';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingPaginateReportCategoriesHandler {
  constructor(private readonly paginateService: ReportingPaginateReportCategoriesService) {}

  @Format(ReportingReportCategoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
