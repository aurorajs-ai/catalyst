/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategory, ReportingUpdateReportCategoryByIdInput } from '@api/graphql';
import {
  ReportingFindReportCategoryByIdService,
  ReportingUpsertReportCategoryService,
} from '@app/reporting/report-category';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain';
import { reportingAssertValidColor } from '@app/reporting/report-category/shared';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingUpsertReportCategoryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly upsertService: ReportingUpsertReportCategoryService,
    private readonly findByIdService: ReportingFindReportCategoryByIdService,
  ) {}

  @EmitEvent('reporting.reportCategory.upserted')
  @ApplySchema(ReportingReportCategoryFieldSchema)
  async main(
    payload: ReportingUpdateReportCategoryByIdInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportCategory> {
    // BR-REPORT-CATEGORY-001: enforce #rrggbb hex format when color is provided.
    if (payload.color != null) {
      reportingAssertValidColor(payload.color);
    }

    await this.upsertService.main(payload as any, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
