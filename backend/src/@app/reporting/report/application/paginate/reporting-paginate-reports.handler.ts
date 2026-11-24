/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { ReportingPaginateReportsService } from '@app/reporting/report/application/paginate/reporting-paginate-reports.service.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingPaginateReportsHandler {
  constructor(private readonly paginateService: ReportingPaginateReportsService) {}

  @Format(ReportingReportFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
