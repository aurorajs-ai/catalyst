/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingDeleteReportByIdService } from '@app/reporting/report/application/delete/reporting-delete-report-by-id.service.js';
import { ReportingFindReportByIdService } from '@app/reporting/report/application/find/reporting-find-report-by-id.service.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingDeleteReportByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ReportingDeleteReportByIdService,
    private readonly findByIdService: ReportingFindReportByIdService,
  ) {}

  @EmitEvent('reporting.report.deleted')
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

    await this.deleteByIdService.main(id, constraint, handlerMeta);

    return report;
  }
}
