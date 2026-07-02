/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingSequelizeReportCategoryRepository } from '@app/reporting/report-category';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingMinReportCategoryService {
  constructor(private readonly repository: ReportingSequelizeReportCategoryRepository) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.repository.min(column, {
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
