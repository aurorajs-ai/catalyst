/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategory, ReportingUpdateReportCategoryByIdInput } from '@api/graphql.js';
import { ReportingFindReportCategoryByIdService } from '@app/reporting/report-category/application/find/reporting-find-report-category-by-id.service.js';
import { ReportingUpdateReportCategoryByIdService } from '@app/reporting/report-category/application/update/reporting-update-report-category-by-id.service.js';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain/index.js';
import { reportingAssertValidColor } from '@app/reporting/report-category/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingUpdateReportCategoryByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ReportingUpdateReportCategoryByIdService,
    private readonly findByIdService: ReportingFindReportCategoryByIdService,
  ) {}

  @EmitEvent('reporting.reportCategory.updated')
  @ApplySchema({ schema: ReportingReportCategoryFieldSchema, operation: 'update' })
  async main(
    payload: ReportingUpdateReportCategoryByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportCategory> {
    // BR-REPORT-CATEGORY-001: enforce #rrggbb hex format when color is being updated.
    if (payload.color != null) {
      reportingAssertValidColor(payload.color);
    }

    const reportCategory = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!reportCategory) {
      throw new NotFoundException(`ReportingReportCategory with id: ${payload.id}, not found`);
    }

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, reportCategory);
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
