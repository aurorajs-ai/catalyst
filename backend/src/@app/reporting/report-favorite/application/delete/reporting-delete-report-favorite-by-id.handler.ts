/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite } from '@api/graphql';
import {
  ReportingDeleteReportFavoriteByIdService,
  ReportingFindReportFavoriteByIdService,
} from '@app/reporting/report-favorite';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingDeleteReportFavoriteByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: ReportingDeleteReportFavoriteByIdService,
    private readonly findByIdService: ReportingFindReportFavoriteByIdService,
  ) {}

  @EmitEvent('reporting.reportFavorite.deleted')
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

    await this.deleteByIdService.main(reportId, accountId, constraint, handlerMeta);

    return reportFavorite;
  }
}
