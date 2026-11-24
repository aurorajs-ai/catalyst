/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS resolved from handlerMeta.currentAccount.id.
 * The generated scaffold took accountId as a plain positional arg and used it
 * directly for both the lookup and the delete — an IDOR (any authenticated
 * caller could delete another account's favorite by supplying that account's
 * id). Mirrors the already-hardened create/update handlers and the
 * toggle-favorite handler in @app/reporting/report.
 */
import { ReportingReportFavorite } from '@api/graphql.js';
import { ReportingDeleteReportFavoriteByIdService } from '@app/reporting/report-favorite/application/delete/reporting-delete-report-favorite-by-id.service.js';
import { ReportingFindReportFavoriteByIdService } from '@app/reporting/report-favorite/application/find/reporting-find-report-favorite-by-id.service.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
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
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportingReportFavorite> {
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingDeleteReportFavoriteById] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    // BR-REPORT-FAVORITE: accountId from JWT principal only — never from a client arg.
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
