/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - Payload type: ExecuteReportInput (replaces ReportingUpdateReportByIdInput).
 *  - Return type: ReportResult (matches SDL ReportingReportResult — no Boolean!).
 *  - No `constraint` arg — SDL reportingExecuteReportReport takes only `payload`.
 *  - @Auth('reporting.report.get') — execute is a read operation gated by the seeded
 *    CRUD permission. The custom reporting.report.execute string is not seeded.
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    Without this the handler throws UnauthorizedException for every caller.
 */
import { IamAccount } from '@api/graphql.js';
import {
  ExecuteReportInput,
  ReportingExecuteReportReportHandler,
} from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { ReportResult } from '@aurora/modules/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.get')
export class ReportingExecuteReportReportResolver {
  constructor(private readonly handler: ReportingExecuteReportReportHandler) {}

  @Mutation('reportingExecuteReportReport')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('payload') payload: ExecuteReportInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportResult> {
    return await this.handler.main(payload, undefined, {
      timezone,
      repositoryOptions: { auditing },
      currentAccount,
    } as any);
  }
}
