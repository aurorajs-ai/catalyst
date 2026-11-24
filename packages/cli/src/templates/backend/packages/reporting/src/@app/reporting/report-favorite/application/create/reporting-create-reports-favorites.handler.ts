/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS resolved from handlerMeta.currentAccount.id
 * — applied to EVERY item in the bulk payload. Any accountId present in an item
 * is silently ignored (mirrors the single create handler).
 */
import { ReportingCreateReportFavoriteInput } from '@api/graphql.js';
import { ReportingCreateReportsFavoritesService } from '@app/reporting/report-favorite/application/create/reporting-create-reports-favorites.service.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingCreateReportsFavoritesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: ReportingCreateReportsFavoritesService,
  ) {}

  @EmitEvent('reporting.reportFavorite.created', { returnInputPayload: true })
  @ApplySchema({ schema: ReportingReportFavoriteFieldSchema, operation: 'create' })
  async main(
    payload: ReportingCreateReportFavoriteInput[],
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<boolean> {
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingCreateReportsFavorites] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    // BR-REPORT-FAVORITE: accountId from JWT principal only — never from payload.
    const sanitizedPayload: ReportingCreateReportFavoriteInput[] = payload.map((item) => ({
      ...item,
      accountId,
    }));

    await this.createService.main(sanitizedPayload, handlerMeta);

    return true;
  }
}
