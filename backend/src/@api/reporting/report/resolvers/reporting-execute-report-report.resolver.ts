/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - Payload type: ReportingExecuteReportInput (generated — execution by report
 *    instance, design D2). Mapped to the engine's ExecuteReportInput via the
 *    shared toExecuteReportInput() (HR-ACL-001: one explicit mapper).
 *  - Return type: ReportResult (matches SDL ReportingReportResult — no Boolean!).
 *  - No `constraint` arg — SDL reportingExecuteReportReport takes only `payload`.
 *  - @Auth('reporting.report.get') — execute is a read operation gated by the seeded
 *    CRUD permission. The custom reporting.report.execute string is not seeded.
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    Without this the handler throws UnauthorizedException for every caller.
 */
import { IamAccount, ReportingExecuteReportInput } from '@api/graphql.js';
import { ReportingExecuteReportReportHandler } from '@app/reporting/report/index.js';
import { toExecuteReportInput } from '@app/reporting/report/application/execute-report/reporting-execute-report.mapper.js';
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
    @Args('payload') payload: ReportingExecuteReportInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<ReportResult> {
    return await this.handler.main(toExecuteReportInput(payload), {
      timezone,
      repositoryOptions: { auditing },
      currentAccount,
    } as any);
  }
}
