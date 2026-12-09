/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingCreateReportCategoryInput, ReportingReportCategory } from '@api/graphql.js';
import { ReportingCreateReportCategoryService } from '@app/reporting/report-category/application/create/reporting-create-report-category.service.js';
import { ReportingFindReportCategoryByIdService } from '@app/reporting/report-category/application/find/reporting-find-report-category-by-id.service.js';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain/index.js';
import { reportingAssertValidColor } from '@app/reporting/report-category/shared/index.js';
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
