/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS resolved from handlerMeta.currentAccount.id.
 * The generated scaffold forwarded the client-supplied `queryStatement`
 * straight to the paginate service with NO account scoping — an IDOR (any
 * authenticated caller could page through another account's favorites by
 * crafting — or omitting — a `where` clause). The fix merges `accountId`
 * into the WHERE clause via the canonical `and` combinator so the client's
 * own filter can narrow the result but can never widen it past the caller's
 * own account. Mirrors the already-hardened get-list handler.
 */
import { Pagination } from '@api/graphql.js';
import { ReportingPaginateReportsFavoritesService } from '@app/reporting/report-favorite/application/paginate/reporting-paginate-reports-favorites.service.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, UnauthorizedException } from '@nestjs/common';

@Injectable()
export class ReportingPaginateReportsFavoritesHandler {
  constructor(private readonly paginateService: ReportingPaginateReportsFavoritesService) {}

  @Format(ReportingReportFavoriteFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<Pagination> {
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingPaginateReportsFavorites] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    // BR-REPORT-FAVORITE: AND the client where with accountId — narrows, never widens.
    // Canonical Aurora Query DSL: `and` as a plain string key (never `[Operator.and]`
    // computed brackets), every comparison as an operator OBJECT (`{ eq: value }`).
    const scopedQueryStatement: QueryStatement = {
      ...queryStatement,
      where: queryStatement?.where
        ? { and: [queryStatement.where, { accountId: { eq: accountId } }] }
        : { accountId: { eq: accountId } },
    };

    return await this.paginateService.main(scopedQueryStatement, constraint, handlerMeta);
  }
}
