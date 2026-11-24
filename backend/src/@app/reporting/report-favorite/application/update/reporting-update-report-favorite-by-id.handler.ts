/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS resolved from handlerMeta.currentAccount.id.
 * Any accountId present in the payload is silently ignored — both the lookup
 * (composite key reportId+accountId) and the write use currentAccount.id.
 */
import { ReportingReportFavorite, ReportingUpdateReportFavoriteByIdInput } from '@api/graphql.js';
import { ReportingFindReportFavoriteByIdService } from '@app/reporting/report-favorite/application/find/reporting-find-report-favorite-by-id.service.js';
import { ReportingUpdateReportFavoriteByIdService } from '@app/reporting/report-favorite/application/update/reporting-update-report-favorite-by-id.service.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingUpdateReportFavoriteByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: ReportingUpdateReportFavoriteByIdService,
    private readonly findByIdService: ReportingFindReportFavoriteByIdService,
  ) {}

  @EmitEvent('reporting.reportFavorite.updated')
  @ApplySchema({ schema: ReportingReportFavoriteFieldSchema, operation: 'update' })
  async main(
    payload: ReportingUpdateReportFavoriteByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportingReportFavorite> {
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingUpdateReportFavoriteById] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    // BR-REPORT-FAVORITE: accountId from JWT principal only — never from payload.
    const reportFavorite = await this.findByIdService.main(
      payload.reportId,
      accountId,
      constraint,
      handlerMeta,
    );

    if (!reportFavorite) {
      throw new NotFoundException(
        `ReportingReportFavorite with reportId: ${payload.reportId}, accountId: ${accountId}, not found`,
      );
    }

    const payloadWithResolvedAccountId: ReportingUpdateReportFavoriteByIdInput = {
      ...payload,
      accountId,
    };
    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payloadWithResolvedAccountId, reportFavorite);

    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        reportId: payload.reportId,
        accountId,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.reportId, accountId, constraint, handlerMeta);
  }
}
