/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingFindReportFavoriteByIdService } from '@app/reporting/report-favorite';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ReportingFindReportFavoriteByIdHandler {
  constructor(private readonly findByIdService: ReportingFindReportFavoriteByIdService) {}

  @Format(ReportingReportFavoriteFieldSchema)
  async main(
    reportId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportFavorite> {
    const reportFavorite = await this.findByIdService.main(
      reportId,
      accountId,
      constraint,
      handlerMeta,
    );

    if (!reportFavorite) {
      throw new NotFoundException(
        `ReportingReportFavorite with reportId: ${reportId}, accountId: ${accountId}, not found`,
      );
    }

    return reportFavorite;
  }
}
