/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategory, ReportingUpdateReportCategoriesInput } from '@api/graphql.js';
import { ReportingGetReportCategoriesService } from '@app/reporting/report-category/application/get/reporting-get-report-categories.service.js';
import { ReportingUpdateReportCategoriesService } from '@app/reporting/report-category/application/update/reporting-update-report-categories.service.js';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain/index.js';
import { reportingAssertValidColor } from '@app/reporting/report-category/shared/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingUpdateReportCategoriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: ReportingUpdateReportCategoriesService,
    private readonly getService: ReportingGetReportCategoriesService,
  ) {}

  @EmitEvent('reporting.reportCategory.updated')
  @ApplySchema({ schema: ReportingReportCategoryFieldSchema, operation: 'update' })
  async main(
    payload: ReportingUpdateReportCategoriesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportCategory[]> {
    // BR-REPORT-CATEGORY-001: enforce #rrggbb hex format when color is being bulk-updated.
    if (payload.color != null) {
      reportingAssertValidColor(payload.color);
    }

    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
