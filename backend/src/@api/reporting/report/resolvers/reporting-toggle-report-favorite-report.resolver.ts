/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - Payload maps the GraphQL input's `id` (report id) to the handler's `reportId`.
 *    The wire type is ReportingUpdateReportByIdInput (field `id`); the handler input is
 *    ToggleReportFavoriteInput (field `reportId`). accountId is ignored (from JWT).
 *  - @Auth('reporting.catalog.access') — toggle-favorite is a viewer action gated by the
 *    end-user catalog permission, never by the admin CRUD permission reporting.report.get.
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    Without this accountId is undefined; the favorite lookup/delete becomes
 *    unscoped by account → IDOR (can delete another account's favorite).
 */
import { IamAccount, ReportingUpdateReportByIdInput } from '@api/graphql.js';
import { ReportingToggleReportFavoriteReportHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.catalog.access')
export class ReportingToggleReportFavoriteReportResolver {
  constructor(private readonly handler: ReportingToggleReportFavoriteReportHandler) {}

  @Mutation('reportingToggleReportFavoriteReport')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: ReportingUpdateReportByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    // Map the GraphQL input's `id` (the report id) to the handler's domain `reportId`.
    // accountId is intentionally NOT forwarded — the handler resolves it from the JWT.
    return await this.handler.main({ reportId: payload.id }, constraint, {
      timezone,
      repositoryOptions: { auditing },
      currentAccount,
    } as any);
  }
}
