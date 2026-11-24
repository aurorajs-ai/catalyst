/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingFindReportByIdService } from '@app/reporting/report/application/find/reporting-find-report-by-id.service.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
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
