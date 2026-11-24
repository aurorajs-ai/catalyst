/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport, ReportingUpdateReportsInput } from '@api/graphql.js';
import { ReportingGetReportsService } from '@app/reporting/report/application/get/reporting-get-reports.service.js';
import { ReportingUpdateReportsService } from '@app/reporting/report/application/update/reporting-update-reports.service.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingUpdateReportsHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: ReportingUpdateReportsService,
    private readonly getService: ReportingGetReportsService,
  ) {}

  @EmitEvent('reporting.report.updated')
  @ApplySchema({ schema: ReportingReportFieldSchema, operation: 'update' })
  async main(
    payload: ReportingUpdateReportsInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
