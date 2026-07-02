/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report-favorite.aurora.yaml
 */
import { ReportingCreateReportFavoriteInput } from '@api/graphql';
import { ReportingCreateReportsFavoritesService } from '@app/reporting/report-favorite';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingCreateReportsFavoritesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ReportingCreateReportsFavoritesService,
  ) {}

  @EmitEvent('reporting.reportFavorite.created', { returnInputPayload: true })
  @ApplySchema(ReportingReportFavoriteFieldSchema)
  async main(
    payload: ReportingCreateReportFavoriteInput[],
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    await this.createService.main(payload, handlerMeta);

    return true;
  }
}
