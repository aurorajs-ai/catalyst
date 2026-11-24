/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingFindReportService } from '@app/reporting/report/application/find/reporting-find-report.service.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ReportingFindReportHandler {
  constructor(private readonly findService: ReportingFindReportService) {}

  @Format(ReportingReportFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport> {
    const report = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!report) {
      throw new NotFoundException(`ReportingReport not found`);
    }

    return report;
  }
}
