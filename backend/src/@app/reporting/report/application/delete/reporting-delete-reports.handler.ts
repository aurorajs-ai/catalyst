/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingDeleteReportsService } from '@app/reporting/report/application/delete/reporting-delete-reports.service.js';
import { ReportingGetReportsService } from '@app/reporting/report/application/get/reporting-get-reports.service.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingDeleteReportsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ReportingDeleteReportsService,
    private readonly getService: ReportingGetReportsService,
  ) {}

  @EmitEvent('reporting.report.deleted')
  @Format(ReportingReportFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport[]> {
    const reports = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return reports;
  }
}
