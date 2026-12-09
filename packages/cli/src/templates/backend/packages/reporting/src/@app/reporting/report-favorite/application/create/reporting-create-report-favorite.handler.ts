/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS resolved from handlerMeta.currentAccount.id.
 * Any accountId present in the payload is silently ignored (mirrors the DTO doc
 * comment on ReportingCreateReportFavoriteDto and the toggle-favorite handler).
 */
import { ReportingCreateReportFavoriteInput, ReportingReportFavorite } from '@api/graphql.js';
import { ReportingCreateReportFavoriteService } from '@app/reporting/report-favorite/application/create/reporting-create-report-favorite.service.js';
import { ReportingFindReportFavoriteByIdService } from '@app/reporting/report-favorite/application/find/reporting-find-report-favorite-by-id.service.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingCreateReportFavoriteHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ReportingCreateReportFavoriteService,
    private readonly findByIdService: ReportingFindReportFavoriteByIdService,
  ) {}

  @EmitEvent('reporting.reportFavorite.created')
  @ApplySchema({ schema: ReportingReportFavoriteFieldSchema, operation: 'create' })
  async main(
    payload: ReportingCreateReportFavoriteInput,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportingReportFavorite> {
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingCreateReportFavorite] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    // BR-REPORT-FAVORITE: accountId from JWT principal only — never from payload.
    const sanitizedPayload: ReportingCreateReportFavoriteInput = { ...payload, accountId };

    await this.createService.main(sanitizedPayload, handlerMeta);

    return await this.findByIdService.main(sanitizedPayload.reportId, accountId, {}, handlerMeta);
  }
}
