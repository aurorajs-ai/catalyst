/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategory } from '@api/graphql';
import { ReportingFindReportCategoryByIdService } from '@app/reporting/report-category/application/find/reporting-find-report-category-by-id.service';
import { ReportingReportCategoryFieldSchema } from '@app/reporting/report-category/domain';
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
