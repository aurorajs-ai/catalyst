/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingCreateReportFavoriteInput, ReportingReportFavorite } from '@api/graphql.js';
import { ReportingDrizzleReportFavoriteRepository } from '@app/reporting/report-favorite/infrastructure/drizzle/reporting-drizzle-report-favorite.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingCreateReportFavoriteService {
  constructor(private readonly repository: ReportingDrizzleReportFavoriteRepository) {}

  async main(
    payload: ReportingCreateReportFavoriteInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
      finderQueryStatement: (aggregate: ReportingReportFavorite) => ({
        where: {
          reportId: { eq: aggregate.reportId },
          accountId: { eq: aggregate.accountId },
        },
      }),
    });
  }
}
