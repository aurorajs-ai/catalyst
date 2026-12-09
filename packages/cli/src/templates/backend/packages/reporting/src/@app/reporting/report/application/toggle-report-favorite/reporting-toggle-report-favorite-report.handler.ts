/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report.module.yaml
 *
 * ToggleReportFavorite — lazy upsert for per-account favorites.
 *
 * BR-REPORT-FAVORITE / BR-HUB-APP-ACCOUNT-001:
 *   accountId is ALWAYS resolved from handlerMeta.currentAccount.id.
 *   Any accountId present in the payload is silently ignored.
 *
 * Behavior:
 *   - No existing row  → create with isFavorite = true.
 *   - Existing row     → delete (removes the favorite).
 */
import { IamAccount } from '@api/graphql.js';
import {
  ReportingCreateReportFavoriteService,
  ReportingDeleteReportsFavoritesService,
  ReportingFindReportFavoriteService,
} from '@app/reporting/report-favorite/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';

export interface ToggleReportFavoriteInput {
  reportId: string;
  /** Ignored — always overridden by currentAccount.id (BR-REPORT-FAVORITE). */
  accountId?: string;
}

@Injectable()
export class ReportingToggleReportFavoriteReportHandler {
  constructor(
    @Inject('REPORTING_FIND_REPORT_FAVORITE_SERVICE')
    private readonly findFavoriteService: Pick<ReportingFindReportFavoriteService, 'main'>,
    @Inject('REPORTING_CREATE_REPORT_FAVORITE_SERVICE')
    private readonly createFavoriteService: Pick<ReportingCreateReportFavoriteService, 'main'>,
    @Inject('REPORTING_DELETE_REPORT_FAVORITE_SERVICE')
    private readonly deleteFavoriteService: Pick<ReportingDeleteReportsFavoritesService, 'main'>,
  ) {}

  async main(
    payload: ToggleReportFavoriteInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: Pick<IamAccount, 'id'> },
  ): Promise<boolean> {
    // BR-REPORT-FAVORITE: accountId from JWT principal only
    const accountId: string | undefined = handlerMeta?.currentAccount?.id;

    if (!accountId) {
      throw new UnauthorizedException(
        '[ReportingToggleReportFavoriteReport] Authenticated account is required. Ensure the endpoint carries @CurrentAccount().',
      );
    }

    const { reportId } = payload;

    // Look up existing favorite row scoped to this account.
    // The find service's first arg IS the QueryStatement directly ({ where: ... }).
    // Wrapping it as { queryStatement: { where } } double-nests it and makes the
    // lookup unscoped → IDOR (would match any account's favorite for that reportId).
    // Aurora Query DSL leaf form is REQUIRED — a bare `{ reportId, accountId }` shorthand
    // (Sequelize-style) is rejected by QueryDslValidator's default-deny whitelist
    // (F3 Drizzle cutover).
    const existing = await this.findFavoriteService.main(
      { where: { reportId: { eq: reportId }, accountId: { eq: accountId } } },
      constraint,
      handlerMeta,
    );

    if (existing) {
      // Second call — remove the favorite
      await this.deleteFavoriteService.main(
        { where: { reportId: { eq: reportId }, accountId: { eq: accountId } } },
        constraint,
        handlerMeta,
      );
      return false;
    }

    // First call — create the favorite
    await this.createFavoriteService.main({ reportId, accountId, isFavorite: true }, handlerMeta);
    return true;
  }
}
