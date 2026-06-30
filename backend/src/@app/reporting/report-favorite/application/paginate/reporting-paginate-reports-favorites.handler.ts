/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { Pagination } from '@api/graphql';
import { ReportingPaginateReportsFavoritesService } from '@app/reporting/report-favorite';
import { ReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class ReportingPaginateReportsFavoritesHandler {
  constructor(private readonly paginateService: ReportingPaginateReportsFavoritesService) {}

  @Format(ReportFavoriteFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    return await this.paginateService.main(queryStatement, constraint, handlerMeta);
  }
}
