/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingReportCategory } from '@api/graphql.js';
import { ReportingFindReportCategoryByIdService } from '@app/reporting/report-category/application/find/reporting-find-report-category-by-id.service.js';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ReportingFindReportCategoryByIdHandler {
  constructor(private readonly findByIdService: ReportingFindReportCategoryByIdService) {}

  @Format(ReportingReportCategoryFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportCategory> {
    const reportCategory = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!reportCategory) {
      throw new NotFoundException(`ReportingReportCategory with id: ${id}, not found`);
    }

    return reportCategory;
  }
}
