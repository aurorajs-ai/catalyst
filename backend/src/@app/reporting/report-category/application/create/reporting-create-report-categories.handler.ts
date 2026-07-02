/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingCreateReportCategoryInput } from '@api/graphql';
import { ReportingCreateReportCategoriesService } from '@app/reporting/report-category';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain';
import { reportingAssertValidColor } from '@app/reporting/report-category/shared';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingCreateReportCategoriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ReportingCreateReportCategoriesService,
  ) {}

  @EmitEvent('reporting.reportCategory.created', { returnInputPayload: true })
  @ApplySchema(ReportingReportCategoryFieldSchema)
  async main(
    payload: ReportingCreateReportCategoryInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // BR-REPORT-CATEGORY-001: enforce #rrggbb hex format on every item in the bulk payload.
    for (const item of payload) {
      reportingAssertValidColor(item.color);
    }

    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
