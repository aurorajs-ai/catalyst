/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import {
  ReportingDeleteReportsFavoritesService,
  ReportingGetReportsFavoritesService,
} from '@app/reporting/report-favorite';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingDeleteReportsFavoritesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ReportingDeleteReportsFavoritesService,
    private readonly getService: ReportingGetReportsFavoritesService,
  ) {}

  @EmitEvent('reporting.reportFavorite.deleted')
  @Format(ReportingReportFavoriteFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportFavorite[]> {
    const reportsFavorites = await this.getService.main(queryStatement, constraint, handlerMeta);

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return reportsFavorites;
  }
}
