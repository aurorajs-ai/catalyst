/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ReportingPaginateReportsService } from '@app/reporting/report';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain';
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
