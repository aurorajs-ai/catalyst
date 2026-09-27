/**
 * Public sub-barrel of `report-catalog/data-access` (task 4.1, HR-BARRELS-004 case 4).
 *
 * `report-catalog` and `reporting/widgets` are two different modules of the same
 * `reporting` bounded context, so a widget/editor file reaching into
 * `report-catalog/data-access/*.fetcher` by deep path would be HR-BARRELS-004
 * case 8. This sub-barrel is the module's public surface for that cross-module
 * consumption; `report-catalog.component.ts` itself keeps its existing relative
 * imports (design D6) — it does not need to go through its own sub-barrel.
 *
 * Only the two fetchers a report widget's editor/execution path needs are
 * exposed here — mapping internals, GraphQL documents and the favorite-toggle
 * fetcher stay module-private.
 */
export { makeExecuteReportFn } from './execute-report.fetcher';
export { queryReportCatalog } from './report-catalog.fetcher';
