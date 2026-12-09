/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingGetReportsService } from '@app/reporting/report/application/get/reporting-get-reports.service.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingGetReportsHandler {
  constructor(private readonly getService: ReportingGetReportsService) {}

  @Format(ReportingReportFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
