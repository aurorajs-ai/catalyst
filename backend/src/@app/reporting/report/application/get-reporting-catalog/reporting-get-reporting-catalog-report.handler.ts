/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source cliter/reporting/report.aurora.yaml
 *
 * GetReportingCatalog — catalog listing handler.
 *
 * Returns a FLAT list of ReportingReport matching the SDL contract
 * (`reportingGetReportingCatalogReport: [ReportingReport]!`). Category grouping
 * and the favorites section are done CLIENT-SIDE in the catalog component — the
 * wire contract is a flat list, NOT a grouped shape.
 *
 * Filters by:
 *   (a) account having the reporting-read permission (dPermissions.all)
 *   (b) report.tenantId IN account.dTenants  (tenant scoping, or NULL = global)
 *   (c) report.isSystem = true  OR  report.accountId = currentAccount.id  (visibility)
 */
import { ReportingReport } from '@api/graphql';
import { ReportingGetReportsService } from '@app/reporting/report';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

// Permission key required to access the catalog.
// Reuses the seeded `reporting.report.get` permission (the YAML-generated seed).
// Custom per-operation permissions (execute, toggle-favorite, get-reporting-catalog)
// are not seeded by `catalyst generate` — using an unseeded permission would 403
// every caller until an operator manually inserts the row.
const REPORTING_READ_PERMISSION = 'reporting.report.get';

@Injectable()
export class ReportingGetReportingCatalogReportHandler {
  constructor(
    @Inject('REPORTING_GET_REPORTS_SERVICE')
    private readonly getReportsService: Pick<ReportingGetReportsService, 'main'>,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<ReportingReport[]> {
    const account = handlerMeta?.currentAccount;

    // (a) Permission gate — return empty if no reporting permission
    const hasPermission = account?.dPermissions?.all?.includes(REPORTING_READ_PERMISSION) ?? false;
    if (!hasPermission) {
      return [];
    }

    const dTenants: string[] = account?.dTenants ?? [];

    // Fetch all reports
    const allReports: ReportingReport[] = await this.getReportsService.main(
      undefined,
      undefined,
      handlerMeta,
    );

    // (b) Tenant scoping + (c) visibility filter. Returned FLAT — the catalog
    // component groups by category and computes the favorites section client-side.
    return allReports.filter((r: any) => {
      // Tenant scope: include if tenantId is null (global) or matches dTenants
      const tenantOk = r.tenantId == null || dTenants.includes(r.tenantId);
      // Visibility: system reports visible to all; account-scoped only to owner
      const visibilityOk = r.isSystem === true || r.accountId === account?.id;
      return tenantOk && visibilityOk;
    });
  }
}
