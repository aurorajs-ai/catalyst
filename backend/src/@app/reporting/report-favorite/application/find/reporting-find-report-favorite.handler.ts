/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source cliter/reporting/report-favorite.aurora.yaml
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS resolved from handlerMeta.currentAccount.id.
 * The generated scaffold forwarded the client-supplied `queryStatement`
 * straight to the find service with NO account scoping — an IDOR (any
 * authenticated caller could read another account's favorite by crafting —
 * or omitting — a `where` clause). The fix merges `accountId` into the WHERE
 * clause via `Operator.and` so the client's own filter can narrow the result
 * but can never widen it past the caller's own account. Mirrors the
 * already-hardened get-list handler.
 */
import { ReportingReportFavorite } from '@api/graphql';
import { ReportingFindReportFavoriteService } from '@app/reporting/report-favorite';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain';
import { Format, HandlerMeta, Operator, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class ReportingFindReportFavoriteHandler {
  constructor(private readonly findService: ReportingFindReportFavoriteService) {}

  @Format(ReportingReportFavoriteFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportingReportFavorite> {
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingFindReportFavorite] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    // BR-REPORT-FAVORITE: AND the client where with accountId — narrows, never widens.
    const scopedQueryStatement: QueryStatement = {
      ...queryStatement,
      where: queryStatement?.where
        ? { [Operator.and]: [queryStatement.where, { accountId }] }
        : { accountId },
    };

    const reportFavorite = await this.findService.main(
      scopedQueryStatement,
      constraint,
      handlerMeta,
    );

    if (!reportFavorite) {
      throw new NotFoundException(`ReportingReportFavorite not found`);
    }

    return reportFavorite;
  }
}
