/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingDrizzleReportCategoryRepository } from '@app/reporting/report-category/infrastructure/drizzle/reporting-drizzle-report-category.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingDeleteReportCategoriesService {
  constructor(private readonly repository: ReportingDrizzleReportCategoryRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const reportCategories = await this.repository.get({
      queryStatement,
      constraint,
      handlerMeta,
    });

    if (reportCategories.length === 0) return;

    await this.repository.delete({
      queryStatement,
      constraint,
      handlerMeta,
      deleteOptions: handlerMeta?.repositoryOptions,
    });
  }
}
