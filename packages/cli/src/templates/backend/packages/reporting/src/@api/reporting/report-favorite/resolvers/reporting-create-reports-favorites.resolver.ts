/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-favorite.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    BR-REPORT-FAVORITE: accountId is resolved from the JWT principal in the
 *    handler for EVERY item in the batch, NEVER from the payload. Without this,
 *    handlerMeta.currentAccount is undefined and the handler's fail-closed
 *    guard rejects every request.
 */
import { IamAccount, ReportingCreateReportFavoriteInput } from '@api/graphql.js';
import { ReportingCreateReportsFavoritesHandler } from '@app/reporting/report-favorite/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.reportFavorite.create')
export class ReportingCreateReportsFavoritesResolver {
  constructor(private readonly handler: ReportingCreateReportsFavoritesHandler) {}

  @Mutation('reportingCreateReportsFavorites')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: ReportingCreateReportFavoriteInput[],
    @Timezone() timezone?: string,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      currentAccount,
      timezone,
    });
  }
}
