/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - Payload type: ToggleReportFavoriteInput (replaces ReportingUpdateReportByIdDto).
 *  - @Auth('reporting.catalog.access') — toggle-favorite is a viewer action (mirrors
 *    hub.launchpad.access gating hub favorites), gated by the end-user catalog permission,
 *    never by the admin CRUD permission reporting.report.get.
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    Without this accountId is undefined; the favorite lookup/delete becomes
 *    unscoped by account → IDOR (can delete another account's favorite).
 */
import { IamAccount } from '@api/graphql.js';
import {
  ReportingToggleReportFavoriteReportHandler,
  ToggleReportFavoriteInput,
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
@Controller('reporting/report/toggle-report-favorite')
@Auth('reporting.catalog.access')
export class ReportingToggleReportFavoriteReportController {
  constructor(private readonly handler: ReportingToggleReportFavoriteReportHandler) {}

  @Post()
  @ApiOperation({ summary: 'toggle-report-favorite report' })
  @ApiCreatedResponse({
    description: 'Returns true when the favorite was created, false when removed.',
    type: Boolean,
  })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body() payload: ToggleReportFavoriteInput,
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
