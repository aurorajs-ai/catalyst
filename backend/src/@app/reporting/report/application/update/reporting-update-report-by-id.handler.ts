/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { ReportingReport, ReportingUpdateReportByIdInput } from '@api/graphql';
import {
  ReportingFindReportByIdService,
  ReportingUpdateReportByIdService,
} from '@app/reporting/report';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingUpdateReportByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ReportingUpdateReportByIdService,
    private readonly findByIdService: ReportingFindReportByIdService,
  ) {}

  @EmitEvent('reporting.report.updated')
  @ApplySchema(ReportingReportFieldSchema)
  async main(
    payload: ReportingUpdateReportByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport> {
    const report = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!report) {
      throw new NotFoundException(`ReportingReport with id: ${payload.id}, not found`);
    }

    const dataToUpdate = Obj.diffAtomic(payload, report);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
