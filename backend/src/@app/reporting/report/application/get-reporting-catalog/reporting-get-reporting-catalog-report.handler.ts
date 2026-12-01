/**
 * @aurora-catalyst-generated (scaffold — hand-written logic applied)
 * @source blueprint/reporting/report.module.yaml
 *
 * GetReportingCatalog — catalog listing handler.
 *
 * Returns a FLAT list of ReportingCatalogReport (design D8) matching the SDL
 * contract (`reportingGetReportingCatalogReport: [ReportingCatalogReport]!`).
 * Category grouping and the favorites section are done CLIENT-SIDE in the
 * catalog component — the wire contract is a flat list, NOT a grouped shape.
 * ReportingCatalogReport is a dedicated read-model type (not the persisted
 * ReportingReport): it drops `selection` (execution no longer needs it, D2)
 * and adds `resultMode` + `filterDescriptors`, both derived from the cube.
 *
 * Filters by:
 *   (a) account having the reporting-read permission (dPermissions.all)
 *   (b)+(c) row-visibility rule — the SAME one execute-by-id enforces
 *       (`reportingIsReportVisible`): tenant scope + isSystem/owner.
 *
 * Enrichment:
 *   (d) favorites field: set to [{ id: account.id }] for reports the current
 *       account has favorited, [] otherwise. Allows the frontend to compute the
 *       favorites section client-side without a separate query.
 *   (e) category relation: eager-loaded via the Aurora Query DSL `relations` node
 *       so category.color reaches the wire. GraphQL field selection alone does NOT
 *       trigger the eager-load — the explicit `relations` node on the QueryStatement
 *       is required.
 *   (f) resultMode + filterDescriptors (D8): derived from the row's cube. No
 *       cube-registration filter is applied — an orphan row cannot survive a
 *       boot (D12), so every listed row's cube resolves.
 */
import {
  ReportingCatalogReport,
  ReportingReport,
  ReportingReportFavorite,
  ReportingReportFilterDescriptor,
} from '@api/graphql.js';
import { ReportingGetReportsFavoritesService } from '@app/reporting/report-favorite/index.js';
import { ReportingGetReportsService } from '@app/reporting/report/application/get/reporting-get-reports.service.js';
import { reportingIsReportVisible } from '@app/reporting/report/shared/index.js';
import { ReportRegistry } from '@aurora/modules/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

// Permission key required to access the catalog.
// End-user permission of the catalog, seeded by hand in `reporting.seed.ts` (precedent:
// `hub.launchpad.access`). It is NOT `reporting.report.get`: that one is the admin CRUD
// permission of the generic report endpoints, which do not filter by account or tenant,
// so granting it to end users would let them read other accounts' private reports.
const REPORTING_READ_PERMISSION = 'reporting.catalog.access';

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
  ): Promise<ReportingCatalogReport[]> {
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

    // (b) Tenant scoping + (c) visibility filter — the SAME row-visibility rule
    // execute-by-id enforces (extracted to reportingIsReportVisible, design D2).
    // Returned FLAT — the catalog component groups by category and computes the
    // favorites section client-side.
    // HR-ACL-001 COMPLY: `r` is the canonical ReportingReport (@api/graphql) —
    // consumed directly, untyped-escape-hatch free.
    const visibleReports = allReports.filter((r) =>
      reportingIsReportVisible(r, { id: account?.id, dTenants }),
    );

    // (e) Cube-level permission filter — discard reports whose cube declares
    //     requiredPermissions that the current account does not hold. D12 removes
    //     every row whose cube is unregistered at boot, so there is no separate
    //     "unregistered → keep" branch to write here.
    const permissionFilteredReports = visibleReports.filter((r) => {
      const cube = this.reportRegistry.findByKey(r.definitionKey);
      const requiredPermissions = cube?.requiredPermissions ?? [];

      return requiredPermissions.every((permission) => accountPermissions.includes(permission));
    });

    // (d) Favorites enrichment — fetch the current account's favorites and mark
    //     each visible report with favorites=[{ id: account.id }] or [].
    const favoriteRows: ReportingReportFavorite[] = await this.getReportsFavoritesService.main(
      {
        where: { accountId: { eq: account?.id }, isFavorite: { eq: true } },
      } satisfies QueryStatement,
      undefined,
      handlerMeta,
    );

    const favoritedReportIds = new Set<string>(favoriteRows.map((row) => row.reportId));

    // (f) resultMode + filterDescriptors (D8): derived from the row's own cube,
    // already resolved above for the permission filter. No cube-registration
    // filter is applied here — an orphan row cannot survive a boot (D12), so
    // every listed row's cube resolves. No `?? 'client'` net — a cube-less row (a
    // boot/deploy race the design accepts as theoretical) leaves resultMode undefined
    // instead of silently reporting a mode that may be wrong.
    //
    // No Sequelize `.get({ plain: true })` unwrap: the report repository is
    // Drizzle-backed (DrizzleCatalystRepository) and always returns plain rows —
    // that historical branch never ran and was the reason this loop needed `any`.
    //
    // HR-ACL-001 COMPLY: ReportingCatalogReport is a DIFFERENT (read-model) type
    // from ReportingReport (drops selection/rowId/categoryId/audit fields, adds
    // resultMode/filterDescriptors — see the file header), so this is an explicit
    // field-by-field PROJECTION, not a `...r` spread asserted into shape. Two
    // targeted local assertions, not a blanket cast: `favorites` deliberately
    // carries a minimal `{ id }` shape (not the full IamAccount the SDL type
    // names — see (d) above); `resultMode`/`filterDescriptors[].widget`/`.operators`
    // are the engine's plain string vocabulary (HR-PORTS-001: the engine cannot
    // import the GraphQL enums) whose values already equal the wire enum's own
    // string values. If D12's boot-time guarantee is ever violated and `cube` is
    // genuinely undefined, `resultMode` becomes GraphQL-`undefined` for a non-null
    // field — Apollo's own null-check fails the response loudly; no extra guard here.
    return permissionFilteredReports.map((r): ReportingCatalogReport => {
      const isFavorited = favoritedReportIds.has(r.id);
      const cube = this.reportRegistry.findByKey(r.definitionKey);
      return {
        id: r.id,
        definitionKey: r.definitionKey,
        name: r.name,
        description: r.description,
        category: r.category,
        owner: r.owner,
        updateFrequency: r.updateFrequency,
        lastRunAt: r.lastRunAt,
        lastRowCount: r.lastRowCount,
        isSystem: r.isSystem,
        visibility: r.visibility,
        favorites: (isFavorited ? [{ id: account.id }] : []) as ReportingCatalogReport['favorites'],
        resultMode: cube?.resultMode as ReportingCatalogReport['resultMode'],
        filterDescriptors: (cube?.filters ?? []).map(({ key, label, widget, operators }) => ({
          id: key,
          label,
          widget: widget as ReportingReportFilterDescriptor['widget'],
          operators: operators as ReportingReportFilterDescriptor['operators'],
        })),
      };
    });
  }
}
