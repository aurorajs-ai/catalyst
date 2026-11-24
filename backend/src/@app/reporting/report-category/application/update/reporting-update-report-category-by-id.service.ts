/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { ReportingUpdateReportCategoryByIdInput } from '@api/graphql.js';
import { ReportingDrizzleReportCategoryRepository } from '@app/reporting/report-category/infrastructure/drizzle/reporting-drizzle-report-category.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingUpdateReportCategoryByIdService {
  constructor(private readonly repository: ReportingDrizzleReportCategoryRepository) {}

  async main(
    payload: ReportingUpdateReportCategoryByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.updateById(payload, {
      constraint,
      handlerMeta,
      updateByIdOptions: handlerMeta?.repositoryOptions,
    });
  }
}
