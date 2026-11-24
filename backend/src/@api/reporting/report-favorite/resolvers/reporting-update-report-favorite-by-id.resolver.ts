/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    BR-REPORT-FAVORITE: accountId is resolved from the JWT principal in the
 *    handler, NEVER from the payload. Without this, handlerMeta.currentAccount
 *    is undefined and the handler's fail-closed guard rejects every request.
 */
import {
  IamAccount,
  ReportingReportFavorite,
  ReportingUpdateReportFavoriteByIdInput,
} from '@api/graphql.js';
import { ReportingUpdateReportFavoriteByIdHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.update')
export class ReportingUpdateReportFavoriteByIdResolver {
  constructor(private readonly handler: ReportingUpdateReportFavoriteByIdHandler) {}

  @Mutation('reportingUpdateReportFavoriteById')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: ReportingUpdateReportFavoriteByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<ReportingReportFavorite> {
    return await this.handler.main(payload, constraint, {
      currentAccount,
      timezone,
    });
  }
}
