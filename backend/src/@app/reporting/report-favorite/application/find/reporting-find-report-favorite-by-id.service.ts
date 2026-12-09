/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 */
import { ReportingReportFavorite } from '@api/graphql.js';
import { ReportingDrizzleReportFavoriteRepository } from '@app/reporting/report-favorite/infrastructure/drizzle/reporting-drizzle-report-favorite.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingFindReportFavoriteByIdService {
  constructor(private readonly repository: ReportingDrizzleReportFavoriteRepository) {}

  async main(
    reportId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportFavorite> {
    const reportFavorite = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        reportId: reportId,
        accountId: accountId,
      },
    });

    return reportFavorite;
  }
}
