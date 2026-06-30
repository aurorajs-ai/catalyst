/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source cliter/reporting/report.aurora.yaml
 *
 * GetReportingCatalog — catalog listing handler.
 *
 * Filters by:
 *   (a) account having the reporting-read permission (dPermissions.all)
 *   (b) report.tenantId IN account.dTenants  (tenant scoping, or NULL = global)
 *   (c) report.isSystem = true  OR  report.accountId = currentAccount.id  (visibility)
 *
 * Returns groups: [{ group: '__favorites__', reports: [...] }, { group: 'Finance', reports: [...] }, ...]
 * Favorites group comes first; category groups follow alphabetically.
 */
import { ReportingReport } from '@api/graphql';
import { ReportingGetReportsService } from '@app/reporting/report';
import { ReportingGetReportsFavoritesService } from '@app/reporting/report-favorite';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

// Permission key required to access the catalog.
// Reuses the seeded `reporting.report.get` permission (the YAML-generated seed).
// Custom per-operation permissions (execute, toggle-favorite, get-reporting-catalog)
// are not seeded by `catalyst generate` — using an unseeded permission would 403
// every caller until an operator manually inserts the row. The read permission is
// the correct gate here: catalog, execute, and toggle-favorite are all read-or-viewer
// actions that become reachable once an admin grants reporting.report.get to a role.
const REPORTING_READ_PERMISSION = 'reporting.report.get';

export interface CatalogGroup {
  group: string;
  reports: ReportingReport[];
}

@Injectable()
export class ReportingGetReportingCatalogReportHandler {
  constructor(
    @Inject('REPORTING_GET_REPORTS_SERVICE')
    private readonly getReportsService: Pick<ReportingGetReportsService, 'main'>,
    @Inject('REPORTING_GET_REPORT_FAVORITES_SERVICE')
    private readonly getReportsFavoritesService: Pick<ReportingGetReportsFavoritesService, 'main'>,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta & { currentAccount?: any },
  ): Promise<CatalogGroup[]> {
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

    // (b) Tenant scoping + (c) visibility filter
    const visibleReports = allReports.filter((r: any) => {
      // Tenant scope: include if tenantId is null (global) or matches dTenants
      const tenantOk = r.tenantId == null || dTenants.includes(r.tenantId);
      // Visibility: system reports visible to all; account-scoped only to owner
      const visibilityOk = r.isSystem === true || r.accountId === account?.id;
      return tenantOk && visibilityOk;
    });

    // Fetch favorites for the current account
    const favorites = await this.getReportsFavoritesService.main(
      {
        where: { accountId: account?.id, isFavorite: true },
      } as any,
      undefined,
      handlerMeta,
    );
    const favoriteReportIds = new Set<string>(favorites?.map((f: any) => f.reportId) ?? []);

    // Build favorites group (top)
    const favoriteReports = visibleReports.filter((r: any) => favoriteReportIds.has(r.id));

    // Build category groups
    const categoryMap = new Map<string, ReportingReport[]>();
    for (const report of visibleReports) {
      const cat: string = (report as any).category ?? 'Other';
      if (!categoryMap.has(cat)) {
        categoryMap.set(cat, []);
      }
      categoryMap.get(cat)!.push(report);
    }

    const categoryGroups: CatalogGroup[] = Array.from(categoryMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([group, reports]) => ({ group, reports }));

    const result: CatalogGroup[] = [];
    if (favoriteReports.length > 0) {
      result.push({ group: '__favorites__', reports: favoriteReports });
    }
    result.push(...categoryGroups);

    return result;
  }
}
