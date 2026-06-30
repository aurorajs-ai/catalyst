/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingFindReportFavoriteService } from '@app/reporting/report-favorite';
import { ReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class ReportingFindReportFavoriteHandler {
  constructor(private readonly findService: ReportingFindReportFavoriteService) {}

  @Format(ReportFavoriteFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportFavorite> {
    const reportFavorite = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!reportFavorite) {
      throw new NotFoundException(`ReportFavorite not found`);
    }

    return reportFavorite;
  }
}
