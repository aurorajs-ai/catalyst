/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingReportFavorite, ReportingUpdateReportFavoriteByIdInput } from '@api/graphql';
import {
  ReportingFindReportFavoriteByIdService,
  ReportingUpdateReportFavoriteByIdService,
} from '@app/reporting/report-favorite';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingUpdateReportFavoriteByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ReportingUpdateReportFavoriteByIdService,
    private readonly findByIdService: ReportingFindReportFavoriteByIdService,
  ) {}

  @EmitEvent('reporting.reportFavorite.updated')
  @ApplySchema(ReportingReportFavoriteFieldSchema)
  async main(
    payload: ReportingUpdateReportFavoriteByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportFavorite> {
    const reportFavorite = await this.findByIdService.main(
      payload.reportId,
      payload.accountId,
      constraint,
      handlerMeta,
    );

    if (!reportFavorite) {
      throw new NotFoundException(
        `ReportingReportFavorite with reportId: ${payload.reportId}, accountId: ${payload.accountId}, not found`,
      );
    }

    const dataToUpdate = Obj.diff(payload, reportFavorite);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        reportId: payload.reportId,
        accountId: payload.accountId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(
      payload.reportId,
      payload.accountId,
      constraint,
      handlerMeta,
    );
  }
}
