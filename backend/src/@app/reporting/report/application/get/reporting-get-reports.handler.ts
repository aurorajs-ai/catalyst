/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingReport } from '@api/graphql';
import { ReportingGetReportsService } from '@app/reporting/report/application/get/reporting-get-reports.service';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain';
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
