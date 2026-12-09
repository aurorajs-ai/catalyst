/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 */
import { ReportingReport, ReportingUpdateReportByIdInput } from '@api/graphql.js';
import { ReportingFindReportByIdService } from '@app/reporting/report/application/find/reporting-find-report-by-id.service.js';
import { ReportingUpdateReportByIdService } from '@app/reporting/report/application/update/reporting-update-report-by-id.service.js';
import { ReportingReportFieldSchema } from '@app/reporting/report/domain/index.js';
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
  @ApplySchema({ schema: ReportingReportFieldSchema, operation: 'update' })
  async main(
    payload: ReportingUpdateReportByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReport> {
    const report = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!report) {
      throw new NotFoundException(`ReportingReport with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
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
