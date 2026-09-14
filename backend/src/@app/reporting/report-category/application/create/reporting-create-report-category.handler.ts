/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingCreateReportCategoryInput, ReportingReportCategory } from '@api/graphql';
import { ReportingCreateReportCategoryService } from '@app/reporting/report-category/application/create/reporting-create-report-category.service';
import { ReportingFindReportCategoryByIdService } from '@app/reporting/report-category/application/find/reporting-find-report-category-by-id.service';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain';
import { reportingAssertValidColor } from '@app/reporting/report-category/shared';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingCreateReportCategoryHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ReportingCreateReportCategoryService,
    private readonly findByIdService: ReportingFindReportCategoryByIdService,
  ) {}

  @EmitEvent('reporting.reportCategory.created')
  @ApplySchema({ schema: ReportingReportCategoryFieldSchema, operation: 'create' })
  async main(
    payload: ReportingCreateReportCategoryInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportCategory> {
    // BR-REPORT-CATEGORY-001: enforce #rrggbb hex format.
    // core-back's varchar handler ignores rules.pattern — handler-body is the enforcement point.
    reportingAssertValidColor(payload.color);

    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
