/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source cliter/reporting/report.aurora.yaml
 *
 * GetReportingCatalog — catalog listing handler.
 *
 * Returns a FLAT list of Report matching the SDL contract
 * (`reportingGetReportingCatalogReport: [Report]!`). Category grouping
 * and the favorites section are done CLIENT-SIDE in the catalog component — the
 * wire contract is a flat list, NOT a grouped shape.
 *
 * Filters by:
 *   (a) account having the reporting-read permission (dPermissions.all)
 *   (b) report.tenantId IN account.dTenants  (tenant scoping, or NULL = global)
 *   (c) report.isSystem = true  OR  report.accountId = currentAccount.id  (visibility)
 *
 * Enrichment:
 *   (d) favorites field: set to [{ id: account.id }] for reports the current
 *       account has favorited, [] otherwise. Allows the frontend to compute the
 *       favorites section client-side without a separate query.
 *   (e) category relation: eager-loaded via the Aurora Query DSL `relations` node
 *       so category.color reaches the wire. GraphQL field selection alone does NOT
 *       trigger the eager-load — the explicit `relations` node on the QueryStatement
 *       is required.
 */
import { ReportingReport } from '@api/graphql.js';
import { ReportingGetReportsFavoritesService } from '@app/reporting/report-favorite/index.js';
import { ReportingGetReportsService } from '@app/reporting/report/application/get/reporting-get-reports.service.js';
import { ReportRegistry } from '@aurora/modules/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

// Permission key required to access the catalog.
// Reuses the seeded `reporting.report.get` permission (the YAML-generated seed).
// Custom per-operation permissions (execute, toggle-favorite, get-reporting-catalog)
// are not seeded by `catalyst generate` — using an unseeded permission would 403
// every caller until an operator manually inserts the row.
const REPORTING_READ_PERMISSION = 'reporting.report.get';

// QueryStatement constraint that eager-loads the category relation via the
// Aurora Query DSL. GraphQL field selection alone does NOT trigger eager-loading
// in this codebase — the `relations` node must be passed explicitly so
// category.color reaches the wire. `DrizzleCatalystRepository`'s public methods
// are still typed with the legacy Sequelize-shaped `QueryStatement` (no `relations`
// key) even though the runtime already consumes the Aurora Query DSL — build a
// properly-typed `QueryStatement` and narrow with a single direct cast at
// the call site (HR-ACL-001 COMPLY: one-step cast, no double-cast escape hatch).
const CATALOG_CONSTRAINT = {
  relations: { category: true },
} satisfies QueryStatement;

@Injectable()
export class ReportingGetReportingCatalogReportHandler {
  constructor(
    @Inject('REPORTING_GET_REPORTS_SERVICE')
    private readonly getReportsService: Pick<ReportingGetReportsService, 'main'>,
    @Inject('REPORTING_GET_REPORT_FAVORITES_SERVICE')
    private readonly getReportsFavoritesService: Pick<ReportingGetReportsFavoritesService, 'main'>,
    @Inject('REPORT_REGISTRY')
    private readonly reportRegistry: Pick<ReportRegistry, 'findByKey'>,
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
    const accountPermissions: string[] = account?.dPermissions?.all ?? [];

    // Fetch all reports with the category relation eager-loaded.
    // The CATALOG_CONSTRAINT passes relations: { category: true } so
    // category.color is populated — GraphQL field selection alone does not trigger it.
    const allReports: ReportingReport[] = await this.getReportsService.main(
      undefined,
      CATALOG_CONSTRAINT,
      handlerMeta,
    );

    // (b) Tenant scoping + (c) visibility filter. Returned FLAT — the catalog
    // component groups by category and computes the favorites section client-side.
    const visibleReports = allReports.filter((r: any) => {
      // Tenant scope: include if tenantId is null (global) or matches dTenants
      const tenantOk = r.tenantId == null || dTenants.includes(r.tenantId);
      // Visibility: system reports visible to all; account-scoped only to owner
      const visibilityOk = r.isSystem === true || r.accountId === account?.id;
      return tenantOk && visibilityOk;
    });

    // (e) Cube-level permission filter — discard reports whose cube declares
    //     requiredPermissions that the current account does not hold.
    //     If the cube is not registered, keep the report (no restriction to enforce).
    const permissionFilteredReports = visibleReports.filter((r: any) => {
      const cube = this.reportRegistry.findByKey(r.definitionKey);

      if (!cube?.requiredPermissions?.length) {
        // No cube registered or no restrictions declared — report is visible
        return true;
      }

      const accountHasAllRequired = cube.requiredPermissions.every((permission) =>
        accountPermissions.includes(permission),
      );

      return accountHasAllRequired;
    });

    // (d) Favorites enrichment — fetch the current account's favorites and mark
    //     each visible report with favorites=[{ id: account.id }] or [].
    const favoriteRows: any[] = await this.getReportsFavoritesService.main(
      {
        where: { accountId: { eq: account?.id }, isFavorite: { eq: true } },
      } satisfies QueryStatement,
      undefined,
      handlerMeta,
    );

    const favoritedReportIds = new Set<string>(favoriteRows.map((row: any) => row.reportId));

    return permissionFilteredReports.map((r: any) => {
      const isFavorited = favoritedReportIds.has(r.id);
      const plain = typeof r.get === 'function' ? r.get({ plain: true }) : { ...r };
      return {
        ...plain,
        favorites: isFavorited ? [{ id: account.id }] : [],
      };
    });
  }
}
