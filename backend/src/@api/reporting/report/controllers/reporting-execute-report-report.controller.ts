/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - Payload type: ExecuteReportInput (replaces ReportingUpdateReportByIdDto).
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
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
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
    @Body() payload: ExecuteReportInput,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
      currentAccount,
    } as any);
  }
}
