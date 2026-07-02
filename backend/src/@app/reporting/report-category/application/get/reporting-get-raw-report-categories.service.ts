/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategory } from '@api/graphql';
import { ReportingSequelizeReportCategoryRepository } from '@app/reporting/report-category';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingGetRawReportCategoriesService {
  constructor(private readonly repository: ReportingSequelizeReportCategoryRepository) {}

  async main(rawSQL?: string, handlerMeta?: HandlerMeta): Promise<ReportingReportCategory[]> {
    return await this.repository.getRaw({
      rawSQL,
      handlerMeta,
    });
  }
}
