/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - Payload type: ReportingExecuteReportInput (generated — execution by report
 *    instance, design D2). Mapped to the engine's ExecuteReportInput via the
 *    shared toExecuteReportInput() (HR-ACL-001: one explicit mapper).
 *  - Return type: ReportResult (matches SDL ReportingReportResult — no Boolean!).
 *  - No `constraint` arg — SDL reportingExecuteReportReport takes only `payload`.
 *  - @Auth('reporting.catalog.access') — execute is an end-user catalog action, gated by the
 *    end-user permission (like hub.launchpad.access), never by reporting.report.get, which
 *    is the admin CRUD permission of the generic report endpoints.
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    Without this the handler throws UnauthorizedException for every caller.
 */
import { IamAccount, ReportingExecuteReportInput } from '@api/graphql.js';
import {
  ReportingExecuteReportReportHandler,
  toExecuteReportInput,
} from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import type { ReportResult } from '@aurora/modules/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.catalog.access')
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
