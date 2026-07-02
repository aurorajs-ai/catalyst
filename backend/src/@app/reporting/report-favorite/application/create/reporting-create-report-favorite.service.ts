/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingCreateReportFavoriteInput, ReportingReportFavorite } from '@api/graphql';
import { ReportingSequelizeReportFavoriteRepository } from '@app/reporting/report-favorite';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingCreateReportFavoriteService {
  constructor(private readonly repository: ReportingSequelizeReportFavoriteRepository) {}

  async main(
    payload: ReportingCreateReportFavoriteInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: ReportingReportFavorite) => ({
        where: {
          reportId: aggregate.reportId,
          accountId: aggregate.accountId,
        },
      }),
    });
  }
}
