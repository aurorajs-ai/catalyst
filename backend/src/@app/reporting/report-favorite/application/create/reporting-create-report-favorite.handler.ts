/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingCreateReportFavoriteInput, ReportingReportFavorite } from '@api/graphql';
import {
  ReportingCreateReportFavoriteService,
  ReportingFindReportFavoriteByIdService,
} from '@app/reporting/report-favorite';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingCreateReportFavoriteHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ReportingCreateReportFavoriteService,
    private readonly findByIdService: ReportingFindReportFavoriteByIdService,
  ) {}

  @EmitEvent('reporting.reportFavorite.created')
  @ApplySchema(ReportingReportFavoriteFieldSchema)
  async main(
    payload: ReportingCreateReportFavoriteInput,
    handlerMeta?: HandlerMeta,
  ): Promise<ReportingReportFavorite> {
    await this.createService.main(payload, handlerMeta);

    return await this.findByIdService.main(payload.reportId, payload.accountId, {}, handlerMeta);
  }
}
