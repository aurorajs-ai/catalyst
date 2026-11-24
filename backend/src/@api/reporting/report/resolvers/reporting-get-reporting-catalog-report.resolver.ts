/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - @Auth('reporting.report.get') — uses the seeded CRUD permission. Custom per-op
 *    permissions (get-reporting-catalog, execute, toggle-favorite) are not emitted by
 *    catalyst generate and would 403 every caller until manually inserted.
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
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('reporting.report.get')
export class ReportingGetReportingCatalogReportResolver {
  constructor(private readonly handler: ReportingGetReportingCatalogReportHandler) {}

  @Query('reportingGetReportingCatalogReport')
  async main(
    @CurrentAccount() currentAccount: IamAccount,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<unknown[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
      currentAccount,
    } as any);
  }
}
