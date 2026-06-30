/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingSequelizeReportFavoriteRepository } from '@app/reporting/report-favorite';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingFindReportFavoriteService {
  constructor(private readonly repository: ReportingSequelizeReportFavoriteRepository) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportFavorite> {
    return await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });
  }
}
