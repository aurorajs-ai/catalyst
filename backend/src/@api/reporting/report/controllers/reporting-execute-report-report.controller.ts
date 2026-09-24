/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - Payload type: ReportingExecuteReportInput (generated — execution by report
 *    instance, design D2). Mapped to the engine's ExecuteReportInput via the
 *    shared toExecuteReportInput() (HR-ACL-001: one explicit mapper).
 *  - No `constraint` body field — execution never accepted a client-supplied
 *    QueryStatement here; the field is dropped entirely (D9 dead surface).
 *  - @Auth('reporting.report.get') — execute is a read operation gated by the seeded
 *    CRUD permission. The custom reporting.report.execute string is not seeded.
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    Without this the handler throws UnauthorizedException for every caller.
 */
import { IamAccount, ReportingExecuteReportInput } from '@api/graphql.js';
import { ReportingExecuteReportReportHandler } from '@app/reporting/report/index.js';
import { toExecuteReportInput } from '@app/reporting/report/application/execute-report/reporting-execute-report.mapper.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, CurrentAccount, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/report/execute-report')
@Auth('reporting.report.get')
export class ReportingExecuteReportReportController {
  constructor(private readonly handler: ReportingExecuteReportReportHandler) {}

  @Post()
  @ApiOperation({ summary: 'execute-report report' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Object,
  })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body() payload: ReportingExecuteReportInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(toExecuteReportInput(payload), {
      timezone,
      repositoryOptions: { auditing },
      currentAccount,
    } as any);
  }
}
