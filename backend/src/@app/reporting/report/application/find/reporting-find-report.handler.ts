/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingReport } from '@api/graphql';
import { ReportingFindReportService } from '@app/reporting/report';
import { ReportFieldSchema } from '@app/reporting/report/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ReportingFindReportHandler {
  constructor(private readonly findService: ReportingFindReportService) {}

  @Format(ReportFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport> {
    const report = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!report) {
      throw new NotFoundException(`Report not found`);
    }

    return report;
  }
}
