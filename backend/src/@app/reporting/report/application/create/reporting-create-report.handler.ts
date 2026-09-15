/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingCreateReportInput, ReportingReport } from '@api/graphql';
import { ReportingCreateReportService } from '@app/reporting/report/application/create/reporting-create-report.service';
import { ReportingFindReportByIdService } from '@app/reporting/report/application/find/reporting-find-report-by-id.service';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingCreateReportHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ReportingCreateReportService,
    private readonly findByIdService: ReportingFindReportByIdService,
  ) {}

  @EmitEvent('reporting.report.created')
  @ApplySchema({ schema: ReportingReportFieldSchema, operation: 'create' })
  async main(
    payload: ReportingCreateReportInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
