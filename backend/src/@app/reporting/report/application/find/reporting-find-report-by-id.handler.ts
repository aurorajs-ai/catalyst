/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingReport } from '@api/graphql';
import { ReportingFindReportByIdService } from '@app/reporting/report/application/find/reporting-find-report-by-id.service';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ReportingFindReportByIdHandler {
  constructor(private readonly findByIdService: ReportingFindReportByIdService) {}

  @Format(ReportingReportFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport> {
    const report = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!report) {
      throw new NotFoundException(`ReportingReport with id: ${id}, not found`);
    }

    return report;
  }
}
