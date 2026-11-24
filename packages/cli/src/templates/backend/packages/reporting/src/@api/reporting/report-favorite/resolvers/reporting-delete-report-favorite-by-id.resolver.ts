/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    BR-REPORT-FAVORITE: accountId is resolved from the JWT principal in the
 *    handler, NEVER from a client-supplied arg. Without this,
 *    handlerMeta.currentAccount is undefined and the handler's fail-closed
 *    guard rejects every request.
 *  - `accountId` GraphQL arg removed (IDOR fix).
 */
import { IamAccount, ReportingReportFavorite } from '@api/graphql.js';
import { ReportingDeleteReportFavoriteByIdHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.delete')
export class ReportingDeleteReportFavoriteByIdResolver {
  constructor(private readonly handler: ReportingDeleteReportFavoriteByIdHandler) {}

  @Mutation('reportingDeleteReportFavoriteById')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('reportId') reportId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportFavorite> {
    return await this.handler.main(reportId, constraint, {
      currentAccount,
      timezone,
    });
  }
}
