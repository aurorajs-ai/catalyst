/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingUpdateReportCategoriesInput } from '@api/graphql';
import { ReportingSequelizeReportCategoryRepository } from '@app/reporting/report-category';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingUpdateAndIncrementReportCategoriesService {
  constructor(private readonly repository: ReportingSequelizeReportCategoryRepository) {}

  async main(
    payload: ReportingUpdateReportCategoriesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateAndIncrement(payload, {
      queryStatement,
      constraint,
      handlerMeta,
      updateAndIncrementOptions: handlerMeta?.repositoryOptions,
    });
  }
}
