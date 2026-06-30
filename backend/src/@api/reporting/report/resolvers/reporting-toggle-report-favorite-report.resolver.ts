/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - Payload type: ToggleReportFavoriteInput (replaces ReportingUpdateReportByIdInput).
 *  - @Auth('reporting.report.get') — toggle-favorite is a viewer action gated by the
 *    seeded read permission. The custom reporting.report.toggle-favorite is not seeded.
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    Without this accountId is undefined; the favorite lookup/delete becomes
 *    unscoped by account → IDOR (can delete another account's favorite).
 */
import { IamAccount } from '@api/graphql';
import {
  ReportingToggleReportFavoriteReportHandler,
  ToggleReportFavoriteInput,
} from '@app/reporting/report';
import { Auth } from '@aurora/decorators';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.get')
export class ReportingToggleReportFavoriteReportResolver {
  constructor(private readonly handler: ReportingToggleReportFavoriteReportHandler) {}

  @Mutation('reportingToggleReportFavoriteReport')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: ToggleReportFavoriteInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
      currentAccount,
    } as any);
  }
}
