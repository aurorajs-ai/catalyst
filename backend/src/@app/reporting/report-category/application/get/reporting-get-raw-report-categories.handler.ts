/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-category.aurora.yaml
 */
import { ReportingReportCategory } from '@api/graphql';
import { ReportingGetRawReportCategoriesService } from '@app/reporting/report-category';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingGetRawReportCategoriesHandler {
  constructor(private readonly getRawService: ReportingGetRawReportCategoriesService) {}

  async main(rawSQL?: string, handlerMeta?: HandlerMeta): Promise<ReportingReportCategory[]> {
    return await this.getRawService.main(rawSQL, handlerMeta);
  }
}
