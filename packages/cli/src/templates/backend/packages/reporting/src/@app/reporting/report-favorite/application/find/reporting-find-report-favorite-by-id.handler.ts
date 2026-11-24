/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS resolved from handlerMeta.currentAccount.id.
 * The generated scaffold took accountId as a plain positional arg and used it
 * directly for the lookup — an IDOR (any authenticated caller could read
 * another account's favorite state by supplying that account's id). Mirrors
 * the already-hardened delete-by-id handler.
 */
import { ReportingReportFavorite } from '@api/graphql.js';
import { ReportingFindReportFavoriteByIdService } from '@app/reporting/report-favorite/application/find/reporting-find-report-favorite-by-id.service.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class ReportingFindReportFavoriteByIdHandler {
  constructor(private readonly findByIdService: ReportingFindReportFavoriteByIdService) {}

  @Format(ReportingReportFavoriteFieldSchema)
  async main(
    reportId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportingReportFavorite> {
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingFindReportFavoriteById] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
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

    return reportFavorite;
  }
}
