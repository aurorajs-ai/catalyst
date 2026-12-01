/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @Auth('reporting.catalog.access') — the end-user permission of the catalog (the
 *    precedent is hub.launchpad.access). It is seeded by hand in reporting.seed.ts because
 *    catalyst generate only emits the CRUD permissions; reporting.report.* stays admin-only.
 *    Must match REPORTING_READ_PERMISSION in the handler.
 *  - @CurrentAccount() param decorator — forwarded to handlerMeta.currentAccount.
 *    Without this the handler permission gate, tenant filter, and visibility filter
 *    all receive undefined → returns empty catalog for all callers.
 */
import { IamAccount } from '@api/graphql.js';
import { ReportingGetReportingCatalogReportHandler } from '@app/reporting/report/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  Auditing,
  AuditingMeta,
  CurrentAccount,
  QueryStatement,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[reporting] report')
@Controller('reporting/report/get-reporting-catalog')
@Auth('reporting.catalog.access')
export class ReportingGetReportingCatalogReportController {
  constructor(private readonly handler: ReportingGetReportingCatalogReportHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'get-reporting-catalog report' })
  @ApiOkResponse({ description: 'The operation has been successfully executed.', type: Array })
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
      currentAccount,
    } as any);
  }
}
