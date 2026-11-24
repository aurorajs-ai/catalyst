/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * BR-REPORT-FAVORITE: accountId ALWAYS resolved from handlerMeta.currentAccount.id.
 * The generated scaffold forwarded the client-supplied `queryStatement`
 * straight to the get/delete services with NO account scoping — an IDOR
 * (any authenticated caller could delete another account's favorites by
 * crafting — or omitting — a `where` clause). The fix merges `accountId`
 * into the WHERE clause via the canonical `and` combinator so the client's
 * own filter can narrow the result but can never widen it past the caller's
 * own account.
 */
import { ReportingReportFavorite } from '@api/graphql.js';
import { ReportingDeleteReportsFavoritesService } from '@app/reporting/report-favorite/application/delete/reporting-delete-reports-favorites.service.js';
import { ReportingGetReportsFavoritesService } from '@app/reporting/report-favorite/application/get/reporting-get-reports-favorites.service.js';
import { ReportingReportFavoriteFieldSchema } from '@app/reporting/report-favorite/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class ReportingDeleteReportsFavoritesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: ReportingDeleteReportsFavoritesService,
    private readonly getService: ReportingGetReportsFavoritesService,
  ) {}

  @EmitEvent('reporting.reportFavorite.deleted')
  @Format(ReportingReportFavoriteFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportingReportFavorite[]> {
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingDeleteReportsFavorites] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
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

    const reportsFavorites = await this.getService.main(
      scopedQueryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(scopedQueryStatement, constraint, handlerMeta);

    return reportsFavorites;
  }
}
