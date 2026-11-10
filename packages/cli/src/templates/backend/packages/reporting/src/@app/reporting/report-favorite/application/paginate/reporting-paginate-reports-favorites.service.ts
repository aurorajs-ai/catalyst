/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.module.yaml
 */
import { ReportingReportFavorite } from '@api/graphql.js';
import { ReportingDrizzleReportFavoriteRepository } from '@app/reporting/report-favorite/infrastructure/drizzle/reporting-drizzle-report-favorite.repository.js';
import { HandlerMeta, Pagination, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingPaginateReportsFavoritesService {
  constructor(private readonly repository: ReportingDrizzleReportFavoriteRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination<ReportingReportFavorite>> {
    const pagination = await this.repository.paginate({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return pagination;
  }
}
