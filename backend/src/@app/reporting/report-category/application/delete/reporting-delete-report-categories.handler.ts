/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategory } from '@api/graphql';
import { ReportingDeleteReportCategoriesService } from '@app/reporting/report-category/application/delete/reporting-delete-report-categories.service';
import { ReportingGetReportCategoriesService } from '@app/reporting/report-category/application/get/reporting-get-report-categories.service';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingDeleteReportCategoriesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ReportingDeleteReportCategoriesService,
    private readonly getService: ReportingGetReportCategoriesService,
  ) {}

  @EmitEvent('reporting.reportCategory.deleted')
  @Format(ReportingReportCategoryFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportCategory[]> {
    const reportCategories = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return reportCategories;
  }
}
