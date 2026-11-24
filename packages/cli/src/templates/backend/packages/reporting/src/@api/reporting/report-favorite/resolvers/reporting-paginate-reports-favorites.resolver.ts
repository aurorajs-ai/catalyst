/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    BR-REPORT-FAVORITE: accountId is resolved from the JWT principal in the
 *    handler, NEVER from the client `query`. Without this,
 *    handlerMeta.currentAccount is undefined and the handler's fail-closed
 *    guard rejects every request.
 */
import { IamAccount, Pagination } from '@api/graphql.js';
import { ReportingPaginateReportsFavoritesHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.get')
export class ReportingPaginateReportsFavoritesResolver {
  constructor(private readonly handler: ReportingPaginateReportsFavoritesHandler) {}

  @Query('reportingPaginateReportsFavorites')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      currentAccount,
      timezone,
    });
  }
}
