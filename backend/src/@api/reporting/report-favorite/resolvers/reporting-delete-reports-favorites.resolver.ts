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
import { IamAccount, ReportingReportFavorite } from '@api/graphql.js';
import { ReportingDeleteReportsFavoritesHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.delete')
export class ReportingDeleteReportsFavoritesResolver {
  constructor(private readonly handler: ReportingDeleteReportsFavoritesHandler) {}

  @Mutation('reportingDeleteReportsFavorites')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportFavorite[]> {
    return await this.handler.main(queryStatement, constraint, {
      currentAccount,
      timezone,
    });
  }
}
