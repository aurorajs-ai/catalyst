/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingSequelizeReportFavoriteRepository } from '@app/reporting/report-favorite';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingFindReportFavoriteByIdService {
  constructor(private readonly repository: ReportingSequelizeReportFavoriteRepository) {}

  async main(
    reportId: string,
    accountId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportFavorite> {
    return await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        reportId: reportId,
        accountId: accountId,
      },
    });
  }
}
