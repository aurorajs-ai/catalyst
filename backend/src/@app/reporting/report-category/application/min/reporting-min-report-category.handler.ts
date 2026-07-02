/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingMinReportCategoryService } from '@app/reporting/report-category';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingMinReportCategoryHandler {
  constructor(private readonly minService: ReportingMinReportCategoryService) {}

  async main(
    column: string,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<number> {
    return await this.minService.main(column, queryStatement, constraint, handlerMeta);
  }
}
