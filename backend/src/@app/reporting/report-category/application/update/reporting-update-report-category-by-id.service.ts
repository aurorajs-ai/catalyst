/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingUpdateReportCategoryByIdInput } from '@api/graphql';
import { ReportingSequelizeReportCategoryRepository } from '@app/reporting/report-category';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingUpdateReportCategoryByIdService {
  constructor(private readonly repository: ReportingSequelizeReportCategoryRepository) {}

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
