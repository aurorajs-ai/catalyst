/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategory, ReportingUpdateReportCategoryByIdInput } from '@api/graphql';
import {
  ReportingFindReportCategoryByIdService,
  ReportingUpdateReportCategoryByIdService,
} from '@app/reporting/report-category';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain';
import { reportingAssertValidColor } from '@app/reporting/report-category/shared';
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
  @ApplySchema(ReportingReportCategoryFieldSchema)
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
